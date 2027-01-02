import {
  ACCESS_AREAS,
  ACCESS_BACKGROUND,
  ACCESS_PAIRS,
  ACCESS_STEPS,
  Permission,
  type AccessArea,
  type AccessGrant,
  type AccessStep,
  type PairsByResource,
  type RankRoleBinding,
  type RoleId,
  type Soldier,
  type Timestamp,
} from '@contracts'
import { isFixedTemplate } from '../policy'
import { compareInstants } from '../time'

// Templates of permissions (D-610): a role read and written as a few areas on one scale, and what each person holds.

const keyOf = (pair: Permission) => `${pair.resource}:${pair.action}`

function pairsIn(pairs: PairsByResource | undefined): Permission[] {
  return Object.entries(pairs ?? {}).flatMap(([resource, actions]) => actions.map((action) => Permission.parse({ resource, action })))
}

/** The steps an area has, lowest first: one that it has nothing for is not among them. */
export function accessSteps(area: AccessArea): AccessStep[] {
  return ACCESS_STEPS.filter((step) => step === 'none' || ACCESS_PAIRS[area][step] !== undefined)
}

/** What every template reads for the app to work: it has no row of its own. */
export function backgroundPairs(): Permission[] {
  return pairsIn(ACCESS_BACKGROUND)
}

/** Every pair of a step in an area, those of the steps before it included. */
export function pairsOfStep(area: AccessArea, step: AccessStep): Permission[] {
  const upTo = ACCESS_STEPS.slice(1, ACCESS_STEPS.indexOf(step) + 1)
  return upTo.flatMap((one) => (one === 'none' ? [] : pairsIn(ACCESS_PAIRS[area][one])))
}

/**
 * Where a role stands in an area: the highest step whose first pair it holds. A role that was made pair by pair may hold
 * less than its step, and is never shown below what it can do.
 */
export function stepOf(pairs: readonly Permission[], area: AccessArea): AccessStep {
  const held = new Set(pairs.map(keyOf))
  return (
    accessSteps(area).findLast((step) => {
      if (step === 'none') return true
      const [first] = pairsIn(ACCESS_PAIRS[area][step])
      return first !== undefined && held.has(keyOf(first))
    }) ?? 'none'
  )
}

export type AccessLevels = Readonly<Record<AccessArea, AccessStep>>

export function levelsOf(pairs: readonly Permission[]): AccessLevels {
  const at = (area: AccessArea) => stepOf(pairs, area)
  return { requests: at('requests'), people: at('people'), joins: at('joins'), setup: at('setup'), access: at('access') }
}

/** The pairs of a role after some of its areas moved to other steps: an area that did not move keeps its pairs as they are. */
export function withLevels(pairs: readonly Permission[], levels: AccessLevels): Permission[] {
  const next = new Map(pairs.map((pair) => [keyOf(pair), pair]))
  for (const pair of backgroundPairs()) next.set(keyOf(pair), pair)
  for (const area of ACCESS_AREAS) {
    if (levels[area] === stepOf(pairs, area)) continue
    for (const pair of pairsOfStep(area, 'approve')) next.delete(keyOf(pair))
    for (const pair of pairsOfStep(area, levels[area])) next.set(keyOf(pair), pair)
  }
  return [...next.values()]
}

/** One thing a person holds: a grant, what their rank gives, or what everyone has who was given nothing. */
export type HeldTemplate =
  | { readonly source: 'grant'; readonly role_id: RoleId; readonly grant: AccessGrant }
  | { readonly source: 'rank' | 'default'; readonly role_id: RoleId; readonly grant: null }

export interface HeldFacts {
  readonly grants: readonly AccessGrant[]
  readonly bindings: readonly RankRoleBinding[]
  readonly baseline: RoleId | null
  readonly now: Timestamp
}

/**
 * What a soldier holds now (D-610), the fixed first and then those with an end, the nearest first. Grants that are switched off
 * are among them. A rank's own roles count while no fixed template is active, and the default is named for who holds nothing else.
 */
export function heldTemplates(soldier: Pick<Soldier, 'id' | 'command_rank_id'>, { grants, bindings, baseline, now }: HeldFacts): HeldTemplate[] {
  const own = grants.filter((grant) => grant.grantee_soldier_id === soldier.id && grant.revoked_at === null && (grant.valid_to === null || compareInstants(grant.valid_to, now) > 0))
  const held = own
    .toSorted((a, b) => {
      if (a.valid_to === null || b.valid_to === null) return Number(a.valid_to !== null) - Number(b.valid_to !== null)
      return compareInstants(a.valid_to, b.valid_to)
    })
    .map((grant): HeldTemplate => ({ source: 'grant', role_id: grant.role_id, grant }))
  const replaced = own.some((grant) => isFixedTemplate(grant) && grant.paused_at === null)
  const ranked = replaced
    ? []
    : [...new Set(bindings.filter((binding) => binding.archived_at === null && binding.command_rank_id === soldier.command_rank_id).map((binding) => binding.role_id))].map(
        (role_id): HeldTemplate => ({ source: 'rank', role_id, grant: null }),
      )
  const all = [...ranked, ...held]
  return all.length > 0 || baseline === null ? all : [{ source: 'default', role_id: baseline, grant: null }]
}
