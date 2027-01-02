import {
  type AvailabilityRuleId,
  type CalendarDate,
  type ChangeSeq,
  type CreateLeavesInput,
  type DeploymentId,
  type Leave,
  type LeaveQuery,
  type LeaveStatus,
  type LeaveType,
  type LeaveTypeGroup,
  type PermissionCheck,
  type Result,
  type Soldier,
  type SoldierId,
  type UnitMembership,
} from '@contracts'
import { LEAVE_PERMISSIONS, addMonths, startOfMonth } from '@domain'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'
import { checkOn } from '../permissions/checks'
import { useCan } from '../permissions/hooks'
import { cachedLeaves, leaveListKey, restoreLeaves, showLeave } from './cache'
import { EVERY_MEMBERSHIP } from '../roster/hooks'
import { byName } from '../roster/roster'
import { QUERY_KEYS } from '../queries/client'
import { steppedItems } from '../forms/order'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import type { WithProperties } from '../properties/properties'
import { usePorts } from '../runtime/context'
import { useSession } from '../session/hooks'
import { monthReach, reachWindow } from '../view-state/reach'
import type { DateWindow } from '../view-state/window'
import { toCreateLeaveBatchInput, toDuplicateLeaveInput, type DuplicateLeaveValues, type LeaveBatchValues } from './batch'
import { optimisticLeave } from './forms'
import { useGivenAnswers, withAsked } from './given'
import { leavesOfInput, sheetIssues, toCreateLeavesInput, type LeaveSheetValues, type RotationOf } from './sheet'
import {
  toCreateLeaveTypeGroupInput,
  toAddRotationLeaveTypeInput,
  toCreateLeaveTypeInput,
  nextRotationLeaveNumber,
  toUpdateLeaveTypeInput,
  typesOfGroup,
  liveGroups,
  type LeaveTypeFormValues,
} from './leaveTypes'

// Reading and changing leave types and leaves (D-113, D-114, D-115).

const WITH_ARCHIVED = { include_archived: true }

/** Statuses the timeline draws (D-070, D-111). */
const DRAWN_STATUSES: LeaveStatus[] = ['pending', 'approved']

/** Every group, archived ones too: a type keeps showing the name of its group. */
export function useLeaveTypeGroups(): Loaded<readonly LeaveTypeGroup[]> {
  const { data } = usePorts()
  return loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveTypeGroups, WITH_ARCHIVED],
      queryFn: () => unwrap(data.repositories.leave_type_groups.list(WITH_ARCHIVED)),
    }),
  )
}

/** Every type, archived ones too: a leave keeps showing its type (D-113). */
export function useLeaveTypes(): Loaded<readonly LeaveType[]> {
  const { data } = usePorts()
  return loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveTypes, WITH_ARCHIVED],
      queryFn: () => unwrap(data.repositories.leave_types.list(WITH_ARCHIVED)),
    }),
  )
}

/** The days a leave list covers: the board's window, or the days a form judges. */
type LeaveSpan = Pick<DateWindow, 'from' | 'to'>

function leaveQueryOf(window: LeaveSpan): LeaveQuery {
  return {
    ids: null,
    window: { start_date: window.from, end_date: window.to },
    soldier_ids: null,
    statuses: DRAWN_STATUSES,
  }
}

/** The pending and approved leaves the actor may see that overlap the window. Loading while there is no window. */
export function useLeaves(window: LeaveSpan | null): Loaded<readonly Leave[]> {
  const { data } = usePorts()
  const query = useMemo(() => (window === null ? null : leaveQueryOf(window)), [window])
  const given = useGivenAnswers()
  const stored: Loaded<readonly Leave[]> = loaded(
    useQuery({
      queryKey: leaveListKey(query ?? NO_WINDOW_QUERY),
      queryFn: (): Promise<readonly Leave[]> => (query === null ? Promise.resolve([]) : unwrap(data.repositories.leaves.list(query))),
      enabled: query !== null,
    }),
  )
  // An answer that can still be taken back shows as it was asked, in its place (D-529).
  return useMemo((): Loaded<readonly Leave[]> => {
    if (stored.status !== 'ready' || given.size === 0) return stored
    return { status: 'ready', value: withAsked(stored.value, given, window) }
  }, [stored, given, window])
}

/**
 * Reads the leaves of `windows` ahead, so a view the actor turns to next, or the range a pinch lands on, opens with its
 * board instead of a loading state (D-501). Each window is read once, as `useLeaves` reads it, and only while `enabled`.
 */
export function usePrefetchLeaves(windows: readonly LeaveSpan[], enabled: boolean): void {
  const { data } = usePorts()
  const client = useQueryClient()
  useEffect(() => {
    if (!enabled) return
    for (const window of windows) {
      const query = leaveQueryOf(window)
      void client.prefetchQuery({ queryKey: leaveListKey(query), queryFn: () => unwrap(data.repositories.leaves.list(query)) })
    }
  }, [client, data, windows, enabled])
}

/**
 * The leaves of every status the actor may see that overlap the window: a rejected or cancelled leave still changed
 * what a day showed (D-293). Loading while there is no window.
 */
export function useLeavesOfAnyStatus(window: LeaveSpan | null): Loaded<readonly Leave[]> {
  const { data } = usePorts()
  const query = useMemo(
    (): LeaveQuery | null =>
      window === null
        ? null
        : { ids: null, window: { start_date: window.from, end_date: window.to }, soldier_ids: null, statuses: null },
    [window],
  )
  return loaded(
    useQuery({
      queryKey: leaveListKey(query ?? NO_WINDOW_QUERY),
      queryFn: (): Promise<readonly Leave[]> => (query === null ? Promise.resolve([]) : unwrap(data.repositories.leaves.list(query))),
      enabled: query !== null,
    }),
  )
}

export interface MonthsLeaves {
  readonly leaves: readonly Leave[]
  /** The month in sight was read: only then does a day with no leave have none. */
  readonly read: boolean
}

/**
 * The leaves of a month and of the two beside it, whatever their status (D-556): a finger that moves sideways finds the next
 * month written, and the one it came from as it left it. Each month is asked for by itself, the ones beside only once the one
 * in sight is here, so that it never waits for them.
 */
export function useMonthsLeaves(month: CalendarDate, today: CalendarDate): MonthsLeaves {
  const first = startOfMonth(month)
  const [before, inSight, after] = useMemo(() => {
    const windowOf = (months: number) => reachWindow(monthReach(addMonths(first, months)), today)
    return [windowOf(-1), windowOf(0), windowOf(1)] as const
  }, [first, today])
  const current = useLeavesOfAnyStatus(inSight)
  const here = current.status === 'ready'
  const previous = useLeavesOfAnyStatus(here ? before : null)
  const next = useLeavesOfAnyStatus(here ? after : null)
  return useMemo(() => {
    const held = [previous, current, next].flatMap((months) => (months.status === 'ready' ? months.value : []))
    return { leaves: [...new Map(held.map((leave) => [leave.id, leave])).values()], read: here }
  }, [previous, current, next, here])
}

/**
 * Leaves and memberships as read at a change number (D-373): every change numbered at or below `seq` is in `leaves`
 * and `memberships`.
 */
export interface CountedLeaves {
  readonly seq: ChangeSeq
  readonly leaves: readonly Leave[]
  readonly memberships: readonly UnitMembership[]
}

/**
 * The leaves `useLeaves` reads and every membership the actor sees, with the organization's change number read first,
 * in the same query (D-402, D-432): a change committed between the reads is in the lists but above the number, so it
 * shows as changed, never as covered. Kept under the leaves' key, so a leave write refreshes it, and a membership write
 * refreshes every table read (a policy table); out of the optimistic lists: its number is a read, not a guess. Loading
 * while there is no window.
 */
export function useCountedLeaves(window: LeaveSpan | null): Loaded<CountedLeaves> {
  const { data } = usePorts()
  const query = useMemo(() => (window === null ? null : leaveQueryOf(window)), [window])
  return loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaves, COUNTED, query],
      queryFn: async (): Promise<CountedLeaves> => {
        const seq = await unwrap(data.repositories.change_counters.current())
        if (query === null) return { seq, leaves: [], memberships: [] }
        const leaves = await unwrap(data.repositories.leaves.list(query))
        const memberships = await unwrap(data.repositories.unit_memberships.list(EVERY_MEMBERSHIP))
        return { seq, leaves, memberships }
      },
      enabled: query !== null,
    }),
  )
}

const COUNTED = 'counted'

/** Never asked: the key of a list that waits for its window. */
const NO_WINDOW_QUERY: LeaveQuery = { ids: null, window: null, soldier_ids: [], statuses: DRAWN_STATUSES }

/**
 * The request sheet (`leaves.createMany`, D-275) with an optimistic update: every leave joins the cached windows it
 * overlaps at once, and a refusal takes them all back, as the command writes all or none. The answer's issues land on
 * the rows the leaves came from.
 */
export function useCreateLeaves() {
  const { data, time } = usePorts()
  const session = useSession()
  const client = useQueryClient()
  const actor = session.status === 'ready' && session.value.status === 'linked' ? session.value : null

  const mutation = useMutation({
    mutationFn: (input: CreateLeavesInput): Promise<Result<Leave[]>> => data.commands.leaves.createMany(input),
    // Pending, and the board, show the leaves at once; a rule that asks for an acknowledgment takes them back (D-142).
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: QUERY_KEYS.leaves })
      const previous = cachedLeaves(client)
      if (actor !== null) {
        const now = time.now()
        for (const leave of leavesOfInput(input)) showLeave(client, optimisticLeave(leave, actor, now))
      }
      return { previous }
    },
    onSettled: async (result, _error, _input, context) => {
      if (result?.ok !== true && context !== undefined) {
        restoreLeaves(client, context.previous)
      }
      await Promise.all(
        [QUERY_KEYS.leaves, QUERY_KEYS.can].map((queryKey) => client.invalidateQueries({ queryKey })),
      )
    },
  })
  return {
    /**
     * `rotationOf` picks each leave's rotation (D-220); `acknowledged` are the soft rules the actor agreed to break,
     * sent again after the dialog (D-047, D-142).
     */
    run: async (
      values: LeaveSheetValues & WithProperties,
      rotationOf: RotationOf,
      acknowledged: readonly AvailabilityRuleId[] = [],
    ): Promise<Result<Leave[]>> => {
      const { input, days } = toCreateLeavesInput(values, rotationOf, acknowledged)
      const result = await mutation.mutateAsync(input)
      if (result.ok || result.error.code !== 'validation_failed') return result
      return { ok: false, error: { ...result.error, issues: sheetIssues(result.error.issues, days) } }
    },
    isPending: mutation.isPending,
  }
}

/**
 * A collective leave (D-012) and a leave's copies (D-049): all or nothing, so no optimistic rows. `acknowledged` are
 * the soft rules the actor agreed to break, sent again after the dialog (D-047, D-142).
 */
export function useLeaveBatchCommands() {
  const { data } = usePorts()
  const keys = [QUERY_KEYS.leaves, QUERY_KEYS.leaveBatches]
  const createBatch = useCommand(
    keys,
    // `deploymentId` is the rotation the form picked for the batch (D-220).
    ({
      values,
      deploymentId,
      acknowledged = [],
    }: {
      values: LeaveBatchValues & WithProperties
      deploymentId: DeploymentId | null
      acknowledged?: readonly AvailabilityRuleId[]
    }) => data.commands.leaves.createBatch(toCreateLeaveBatchInput(values, deploymentId, acknowledged)),
  )
  const duplicate = useCommand(
    keys,
    ({ source, values, acknowledged = [] }: { source: Leave; values: DuplicateLeaveValues; acknowledged?: readonly AvailabilityRuleId[] }) =>
      data.commands.leaves.duplicate(toDuplicateLeaveInput(source, values, acknowledged)),
  )
  return { createBatch, duplicate }
}

export function useLeaveTypeCommands() {
  const { data } = usePorts()
  const types = data.commands.leave_types
  const keys = [QUERY_KEYS.leaveTypes, QUERY_KEYS.leaveTypeGroups]

  const create = useCommand(keys, ({ values, all }: { values: LeaveTypeFormValues; all: readonly LeaveType[] }) =>
    types.create(toCreateLeaveTypeInput(values, all)),
  )
  const update = useCommand(
    keys,
    async ({ type, openedVersion, values }: { type: LeaveType; openedVersion: number; values: LeaveTypeFormValues }) => {
      const input = toUpdateLeaveTypeInput(type, openedVersion, values)
      const unchanged: Result<LeaveType> = { ok: true, value: type }
      return input === null ? unchanged : types.update(input)
    },
  )
  /** A type of the built-in group, with no form (D-347): `nameOf` gives the name for its number, from i18n. */
  const addRotation = useCommand(
    keys,
    ({ group, all, nameOf }: { group: LeaveTypeGroup; all: readonly LeaveType[]; nameOf: (number: number) => string }) =>
      types.create(toAddRotationLeaveTypeInput(group, all, nameOf(nextRotationLeaveNumber(group, all)))),
  )
  const archive = useCommand(keys, (type: LeaveType) => types.archive({ id: type.id, expected_version: type.version }))
  const restore = useCommand(keys, (type: LeaveType) => types.restore({ id: type.id, expected_version: type.version }))
  /** Up or down inside its group (D-113). */
  const step = useCommand(
    keys,
    async ({ type, direction, all }: { type: LeaveType; direction: -1 | 1; all: readonly LeaveType[] }) => {
      const items = steppedItems(typesOfGroup(all, type.group_id), type, direction)
      const unchanged: Result<LeaveType[]> = { ok: true, value: [] }
      return items === null ? unchanged : types.reorder({ items })
    },
  )
  return { create, addRotation, update, archive, restore, step }
}

export function useLeaveTypeGroupCommands() {
  const { data } = usePorts()
  const groups = data.commands.leave_type_groups
  const keys = [QUERY_KEYS.leaveTypeGroups]

  const create = useCommand(keys, ({ name, all }: { name: string; all: readonly LeaveTypeGroup[] }) =>
    groups.create(toCreateLeaveTypeGroupInput(name, all)),
  )
  const rename = useCommand(keys, ({ group, openedVersion, name }: { group: LeaveTypeGroup; openedVersion: number; name: string }) => {
    if (name === group.name) {
      const unchanged: Result<LeaveTypeGroup> = { ok: true, value: group }
      return Promise.resolve(unchanged)
    }
    return groups.update({ id: group.id, expected_version: openedVersion, changes: { name } })
  })
  const archive = useCommand(keys, (group: LeaveTypeGroup) => groups.archive({ id: group.id, expected_version: group.version }))
  const restore = useCommand(keys, (group: LeaveTypeGroup) =>
    groups.restore({ id: group.id, expected_version: group.version }),
  )
  const step = useCommand(
    keys,
    async ({ group, direction, all }: { group: LeaveTypeGroup; direction: -1 | 1; all: readonly LeaveTypeGroup[] }) => {
      const items = steppedItems(liveGroups(all), group, direction)
      const unchanged: Result<LeaveTypeGroup[]> = { ok: true, value: [] }
      return items === null ? unchanged : groups.reorder({ items })
    },
  )
  return { create, rename, archive, restore, step }
}

// ---------------------------------------------------------------------- hints

const TYPE_CHECKS = {
  create: { permission: { resource: 'leave_types', action: 'create' }, target: { kind: 'organization' } },
  update: { permission: { resource: 'leave_types', action: 'update' }, target: { kind: 'organization' } },
  archive: { permission: { resource: 'leave_types', action: 'delete' }, target: { kind: 'organization' } },
} as const satisfies Record<string, PermissionCheck>

const TYPE_CHECK_LIST: readonly PermissionCheck[] = Object.values(TYPE_CHECKS)

/** Both tables are `leave_types` at organization scope (D-113). */
export function useLeaveTypePermissions() {
  const can = useCan(TYPE_CHECK_LIST)
  return { create: can(TYPE_CHECKS.create), update: can(TYPE_CHECKS.update), archive: can(TYPE_CHECKS.archive) }
}

/**
 * Who the actor may create a leave for, and approve now, among the soldiers they see (D-114, D-115). The form offers
 * active soldiers only (D-125); the command still takes an inactive one. A hint: the command decides again.
 */
/** What creating, approving and copying a leave asks about each soldier in sight. */
export function leaveCreationChecks(soldiers: readonly Soldier[]): PermissionCheck[] {
  return soldiers.flatMap((soldier) => [
    checkOn(LEAVE_PERMISSIONS.create, soldier.id),
    checkOn(LEAVE_PERMISSIONS.approve, soldier.id),
    checkOn(LEAVE_PERMISSIONS.duplicate, soldier.id),
  ])
}

export function useLeaveCreation(soldiers: readonly Soldier[]) {
  const checks = useMemo(() => leaveCreationChecks(soldiers), [soldiers])
  const can = useCan(checks)
  const session = useSession()
  const self = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  return useMemo(() => {
    const offered = soldiers.filter((soldier) => soldier.status === 'active' && soldier.archived_at === null).toSorted(byName)
    const creatable = offered.filter((soldier) => can(checkOn(LEAVE_PERMISSIONS.create, soldier.id)))
    return {
      /** The soldiers a leave can be created for, by name (D-094). */
      soldiers: creatable,
      any: creatable.length > 0,
      /** The one soldier, when it is the actor alone: a form that asks for them needs no field for who (D-511, S16; D-524). */
      selfOnly: creatable.length === 1 && creatable[0]?.id === self,
      /** Whether the actor may approve a soldier other than themselves: who the inbox is for (D-120, D-299). */
      approvesOthers: soldiers.some((soldier) => soldier.id !== self && can(checkOn(LEAVE_PERMISSIONS.approve, soldier.id))),
      canApprove: (soldierId: SoldierId) => can(checkOn(LEAVE_PERMISSIONS.approve, soldierId)),
      /** Who a leave can be copied to (`leaves:duplicate`, D-049), by name. */
      duplicable: offered.filter((soldier) => can(checkOn(LEAVE_PERMISSIONS.duplicate, soldier.id))),
    }
  }, [can, self, soldiers])
}
