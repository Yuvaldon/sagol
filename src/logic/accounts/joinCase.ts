import { NAME_MATCH } from '@config'
import type { AccountLinkRequest, CalendarDate, LinkAssessment, LinkReviewReason, Soldier, SoldierAccount, SoldierId, SoldierPrivate, Unit, UnitId, UnitMembership } from '@contracts'
import { namesClose, normalizeEmail, normalizePersonalId, primaryUnitOn } from '@domain'
import { useMemo } from 'react'
import { useSoldierAccounts } from '../access/hooks'
import { useActor } from '../leaves/workflowHooks'
import { byName } from '../roster/roster'
import { useMemberships, useSoldierPrivate, useSoldiers } from '../roster/hooks'
import { useToday } from '../session/today'
import { useUnits } from '../units/hooks'
import type { JoinEntry } from './bulk'
import { useLinkPlacements } from './hooks'

// What a commander is asked about one who wants to join (D-549): whether it is a soldier of the unit, and what of the two does
// not match. What the card holds is never changed by an answer; only what it lacks is filled (D-030, D-449).

/** Something of a request that does not agree with the soldier's card, with both values where the reader has them. */
export type JoinDifference =
  | { readonly field: 'personal_id' | 'email' | 'name'; readonly asked: string; /** NULL where the reader may not see it: that the two differ is all there is to say. */ readonly held: string | null }
  /** The card has no personal number: the one that was typed is written on it. */
  | { readonly field: 'no_personal_id'; readonly asked: string }
  | { readonly field: 'not_typed' }
  | { readonly field: 'unlinked_before' }

export interface JoinSubject {
  readonly soldier: Pick<Soldier, 'first_name' | 'last_name'>
  /** NULL where the reader may not see them. */
  readonly details: Pick<SoldierPrivate, 'personal_id' | 'invite_email'> | null
  /** The account was this soldier's once, and was unlinked. */
  readonly unlinkedBefore: boolean
  /** What the server found, which also reads what the reader may not. */
  readonly found?: LinkReviewReason | null
}

const nameOf = (one: Pick<Soldier, 'first_name' | 'last_name'>) => `${one.first_name} ${one.last_name}`

/** What to say of a request beside one soldier, the personal number first. Empty when everything agrees. */
export function joinDifferences(
  request: Pick<AccountLinkRequest, 'claimed_personal_id' | 'email' | 'first_name' | 'last_name'>,
  { soldier, details, unlinkedBefore, found = null }: JoinSubject,
): JoinDifference[] {
  const asked = request.claimed_personal_id === null ? null : normalizePersonalId(request.claimed_personal_id)
  const differences: JoinDifference[] = []
  if (asked === null) differences.push({ field: 'not_typed' })
  else if (details !== null && details.personal_id === null) differences.push({ field: 'no_personal_id', asked })
  else if (details !== null && details.personal_id !== null && normalizePersonalId(details.personal_id) !== asked) {
    differences.push({ field: 'personal_id', asked, held: details.personal_id })
  }
  else if (details === null && (found === 'personal_id_differs' || found === 'email_and_id_differ')) differences.push({ field: 'personal_id', asked, held: null })
  const invited = details?.invite_email ?? null
  if (invited !== null && normalizeEmail(invited) !== normalizeEmail(request.email)) differences.push({ field: 'email', asked: request.email, held: invited })
  else if (details === null && (found === 'invite_email_differs' || found === 'email_and_id_differ')) differences.push({ field: 'email', asked: request.email, held: null })
  if (!namesClose(request, soldier, NAME_MATCH)) differences.push({ field: 'name', asked: nameOf(request), held: nameOf(soldier) })
  if (unlinkedBefore) differences.push({ field: 'unlinked_before' })
  return differences
}

/** One text beside another, in the parts they share and the one they do not: what a reader looks for between two numbers. */
export function differingParts(text: string, other: string): { readonly before: string; readonly differs: string; readonly after: string } {
  const shorter = Math.min(text.length, other.length)
  let start = 0
  while (start < shorter && text[start] === other[start]) start += 1
  let end = 0
  while (end < shorter - start && text[text.length - 1 - end] === other[other.length - 1 - end]) end += 1
  return { before: text.slice(0, start), differs: text.slice(start, text.length - end), after: text.slice(text.length - end) }
}

/**
 * Where one the unit does not know is added: the commander's own unit, where they may add to it; else the one that holds the
 * most people, and then the first. NULL where they may add to none.
 */
export function joinUnit(placeable: readonly Unit[], unitOf: ReadonlyMap<SoldierId, UnitId>, actor: SoldierId | null): Unit | null {
  const mine = actor === null ? undefined : unitOf.get(actor)
  const own = placeable.find((unit) => unit.id === mine)
  if (own !== undefined) return own
  const sizes = new Map<UnitId, number>()
  for (const unit of unitOf.values()) sizes.set(unit, (sizes.get(unit) ?? 0) + 1)
  return placeable.reduce<Unit | null>((best, unit) => (best === null || (sizes.get(unit.id) ?? 0) > (sizes.get(best.id) ?? 0) ? unit : best), null)
}

/** The soldiers a request may be linked to by hand: live, and with no account of their own. */
export function joinableSoldiers(soldiers: readonly Soldier[], accounts: readonly Pick<SoldierAccount, 'soldier_id' | 'revoked_at'>[]): Soldier[] {
  const linked = new Set(accounts.filter((account) => account.revoked_at === null).map((account) => account.soldier_id))
  return soldiers.filter((soldier) => soldier.archived_at === null && !linked.has(soldier.id)).toSorted(byName)
}

export type JoinQuestion =
  | { readonly kind: 'one'; readonly soldier: Soldier; readonly differences: readonly JoinDifference[] }
  /** Several may be the one, and a person chooses. */
  | { readonly kind: 'several'; readonly soldiers: readonly Soldier[] }
  /** Nobody of the unit matches: they are added to `unit`, where the reader may add. */
  | { readonly kind: 'new'; readonly unit: Unit | null; readonly typed: string | null }

/** Whom the request may be: the one a person picked, else the assessment's own. */
function candidatesOf(assessment: LinkAssessment, picked: SoldierId | null): readonly SoldierId[] {
  return picked === null ? assessment.candidates.map((candidate) => candidate.soldier_id) : [picked]
}

const NOBODY: readonly Soldier[] = []
const NO_UNITS: readonly Unit[] = []
const NO_PLACES: readonly UnitMembership[] = []
const NO_ACCOUNTS: readonly SoldierAccount[] = []

/** The question of one request, and whom else it may be. `picked` is the one chosen by hand. NULL until it is read. */
export function useJoinQuestion({ request, assessment }: JoinEntry, picked: SoldierId | null): { readonly question: JoinQuestion | null; readonly others: readonly Soldier[]; readonly today: CalendarDate | null } {
  const soldiers = useSoldiers()
  const accounts = useSoldierAccounts()
  const units = useUnits()
  const memberships = useMemberships()
  const actor = useActor()
  const today = useToday()
  const live = soldiers.status === 'ready' ? soldiers.value : NOBODY
  const held = accounts.status === 'ready' ? accounts.value : NO_ACCOUNTS
  const allUnits = units.status === 'ready' ? units.value : NO_UNITS
  const placements = useLinkPlacements(allUnits)
  const may = useMemo(() => live.filter((soldier) => candidatesOf(assessment, picked).includes(soldier.id)), [live, assessment, picked])
  const [first] = may
  const one = first !== undefined && may.length === 1 ? first : null
  const details = useSoldierPrivate(one?.id ?? null, true)
  const places = memberships.status === 'ready' ? memberships.value : NO_PLACES
  const question = useMemo((): JoinQuestion | null => {
    if (soldiers.status !== 'ready' || units.status !== 'ready' || today === null) return null
    if (may.length > 1) return { kind: 'several', soldiers: may }
    if (one !== null) {
      if (details.status === 'loading') return null
      const unlinkedBefore =
        picked === null
          ? assessment.readiness === 'needs_review' && assessment.reason === 'previously_unlinked'
          : held.some((account) => account.soldier_id === one.id && account.auth_user_id === request.auth_user_id && account.revoked_at !== null)
      return { kind: 'one', soldier: one, differences: joinDifferences(request, { soldier: one, details: details.status === 'ready' ? details.value : null, unlinkedBefore, found: picked === null && assessment.readiness === 'needs_review' ? assessment.reason : null }) }
    }
    const unitOf = new Map<SoldierId, UnitId>()
    for (const soldier of soldiers.value) {
      const unit = primaryUnitOn(places, soldier.id, today)
      if (unit !== null) unitOf.set(soldier.id, unit)
    }
    const placeable = units.value.filter((unit) => placements.placeIn(unit.id))
    return { kind: 'new', unit: joinUnit(placeable, unitOf, actor?.soldier_id ?? null), typed: request.claimed_personal_id }
  }, [soldiers, units, today, may, one, details, assessment, picked, held, request, places, placements, actor])
  const others = useMemo(() => joinableSoldiers(live, held), [live, held])
  return { question, others, today }
}
