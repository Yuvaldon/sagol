import {
  AvailabilityEffect,
  SoldierStatus,
  type Deployment,
  type Leave,
  type LeaveType,
  type SheetLink,
  type SheetOverview,
  type SheetPerson,
  type Soldier,
  type SoldierId,
  type Timestamp,
} from '@contracts'
import { APPROVED_ONLY, createRotationMembership, effectiveEffect, isClosedRotation, statusCounts, type MembershipRotation, type RotationMembershipData } from '../availability'
import { isAdministrator, type PolicyContext } from '../policy'
import { millisecondsUntil, type DateSpan } from '../time'
import type { NamedSoldier } from './names'
import type { SheetSoldier } from './plan'

// Who and what the sync speaks of (D-600), and how it stands.

/** Who may link the organization to a sheet, see how it stands and settle what differs. */
export function mayLinkSheet(context: PolicyContext, soldierId: SoldierId): boolean {
  return isAdministrator(context, soldierId)
}

/** The app's side of the sync. Full contract rows fit. */
export interface SheetSource extends RotationMembershipData {
  readonly soldiers: readonly (NamedSoldier & Pick<Soldier, 'status' | 'archived_at'>)[]
  readonly leaves: readonly Pick<Leave, 'id' | 'soldier_id' | 'leave_type_id' | 'start_date' | 'end_date' | 'status' | 'availability_effect_override'>[]
  readonly leave_types: readonly Pick<LeaveType, 'id' | 'availability_effect'>[]
  readonly deployments: readonly (MembershipRotation & Pick<Deployment, 'archived_at' | 'closed_at'>)[]
  readonly sheet_people: readonly Pick<SheetPerson, 'soldier_id' | 'sheet_name' | 'is_marked' | 'is_overruled'>[]
}

/**
 * The soldiers who were matched to a name, with their leaves and the days they serve, and those who serve in a rotation that is
 * open and whom nobody matched yet. Who was archived is in neither: their rows stay as they are.
 */
export function soldiersOfSheet(source: SheetSource): { readonly matched: readonly SheetSoldier[]; readonly unmatched: readonly NamedSoldier[] } {
  const membership = createRotationMembership(source)
  const rotations = source.deployments.filter((rotation) => rotation.archived_at === null)
  const types = new Map(source.leave_types.map((type) => [type.id, type]))
  const people = new Map(source.sheet_people.map((person) => [person.soldier_id, person]))
  const daysIn = (soldierId: SoldierId, among: typeof rotations): DateSpan[] => among.flatMap((rotation) => membership.daysOf(rotation, soldierId))
  const matched: SheetSoldier[] = []
  const unmatched: NamedSoldier[] = []
  for (const soldier of source.soldiers) {
    if (soldier.archived_at !== null) continue
    const person = people.get(soldier.id)
    if (person === undefined) {
      const serves = daysIn(soldier.id, rotations.filter((rotation) => !isClosedRotation(rotation)))
      if (soldier.status === SoldierStatus.enum.active && serves.length > 0) unmatched.push(soldier)
    } else if (person.sheet_name !== null) {
      matched.push({
        soldier_id: soldier.id,
        sheet_name: person.sheet_name,
        is_marked: person.is_marked,
        is_overruled: person.is_overruled,
        leaves: source.leaves
          .filter((leave) => leave.soldier_id === soldier.id)
          .map((leave) => ({
            id: leave.id,
            start_date: leave.start_date,
            end_date: leave.end_date,
            is_away: statusCounts(leave.status, APPROVED_ONLY) && effectiveEffect(leave, types.get(leave.leave_type_id)) === AvailabilityEffect.enum.unavailable,
          })),
        serves: daysIn(soldier.id, rotations),
      })
    }
  }
  return { matched, unmatched }
}

/**
 * How the sync stands. `equal`: every day of everyone was read as the same, and not long ago. `checking`: it was linked or started
 * and did not read the sheet since. `trouble`: a run failed, something differs, someone has no name there, or nothing was heard for too long.
 */
export type SheetHealth = 'paused' | 'checking' | 'equal' | 'trouble'

export interface SheetHealthLimits {
  /** A last reading older than this says nothing of now. */
  readonly staleMs: number
}

export type SheetStanding = Pick<SheetOverview, 'unmatched' | 'read_at'> & {
  readonly link: Pick<SheetLink, 'is_active' | 'failure' | 'differences' | 'checked_at' | 'equal_at' | 'changed_at'> | null
}

/** NULL: nothing was linked yet. */
export function sheetHealth({ link, unmatched, read_at }: SheetStanding, limits: SheetHealthLimits): SheetHealth | null {
  if (link === null) return null
  const isFresh = (at: Timestamp) => millisecondsUntil(at, read_at) <= limits.staleMs
  if (!link.is_active) return link.checked_at === null && link.failure === null && isFresh(link.changed_at) ? 'checking' : 'paused'
  if (link.failure !== null || link.differences.length > 0 || unmatched.length > 0) return 'trouble'
  if (link.equal_at !== null && isFresh(link.equal_at)) return 'equal'
  return isFresh(link.changed_at) ? 'checking' : 'trouble'
}
