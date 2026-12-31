import {
  AvailabilityEffect,
  LeaveCommentId,
  LeaveId,
  LeaveStatus,
  type AvailabilityRuleId,
  type CalendarDate,
  type Deployment,
  type CommentVisibility,
  type Leave,
  type LeaveComment,
  type LeaveEvent,
  type LeaveTransition,
  type PermissionCheck,
  type Result,
  type SoldierId,
} from '@contracts'
import {
  COMMENT_PERMISSIONS,
  LEAVE_PERMISSIONS,
  compareDates,
  effectiveEffect,
  isRotationLeaveType,
  myRotationFigures,
  spanCovers,
  type DateSpan,
  type MyRotationFigures,
  type RotationMembership,
  type SoldierDay,
} from '@domain'
import { FEATURE_IDS } from '@config'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { checkOn } from '../permissions/checks'
import { useCan, useCanAnswers } from '../permissions/hooks'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import type { WithProperties } from '../properties/properties'
import { usePorts } from '../runtime/context'
import { useFeature } from '../runtime/features'
import { useSoldiersWithArchived } from '../roster/hooks'
import { useCurrentOrganization, useSession } from '../session/hooks'
import { useToday } from '../session/today'
import { useLeaveTypeGroups, useLeaveTypes } from './hooks'
import { useDeployments, useLoadedRotationMembership } from '../deployments/hooks'
import { useGivenAnswers, withAsked } from './given'
import { cachedLeaves, leaveKey, leaveListKey, restoreLeaves, showLeave } from './cache'
import {
  EDIT_PERMISSION,
  actingPermissions,
  PENDING_QUERY,
  myLeaveGroups,
  myNextDays,
  myLeavesQuery,
  type MyLeaves,
  closedLeaves,
  closedQuery,
  editReturnsToPending,
  isEditable,
  leaveAfterStep,
  leaveSteps,
  leaveThread,
  myDays,
  pendingRequests,
  toTransitionInput,
  toUpdateLeaveInput,
  type LeaveSoldierState,
  type MyDay,
  type LeaveEditValues,
  type ThreadEntry,
} from './workflow'
import { calendarEvents, type CalendarEvent } from './calendarEvents'
import { myRound, type MyRound, type RoundDay } from './myRound'

// Reading and changing one leave, and the lists of the inbox (D-117 … D-120).

export function useActor() {
  const session = useSession()
  return session.status === 'ready' && session.value.status === 'linked' ? session.value : null
}

/** One leave, of any status. An id that is not a leave's, or a leave the actor cannot see, fails `not_found`. */
export function useLeave(id: string): Loaded<Leave> {
  const { data } = usePorts()
  const parsed = LeaveId.safeParse(id)
  const leaveId = parsed.success ? parsed.data : null
  const state: Loaded<Leave | null> = loaded(
    useQuery({
      queryKey: leaveId === null ? [...QUERY_KEYS.leaves, { id: null }] : leaveKey(leaveId),
      queryFn: () => (leaveId === null ? Promise.resolve(null) : unwrap(data.repositories.leaves.get(leaveId))),
    }),
  )
  if (state.status !== 'ready') return state
  return state.value === null ? { status: 'failed', error: { code: 'not_found' } } : { status: 'ready', value: state.value }
}

/** The events and the comments of a leave the actor may read, as one thread (D-119); the events alone where comments are out of sight (D-526). */
export function useLeaveThread(leaveId: LeaveId): Loaded<readonly ThreadEntry[]> {
  const { data } = usePorts()
  const written = useFeature(FEATURE_IDS.leaveComments)
  const query = useMemo(() => ({ leave_id: leaveId }), [leaveId])
  // Every event of the leave: numbered after 0 (D-373).
  const eventQuery = useMemo(() => ({ leave_ids: [leaveId], after_seq: 0 }), [leaveId])
  const events: Loaded<readonly LeaveEvent[]> = loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveEvents, eventQuery],
      queryFn: () => unwrap(data.repositories.leave_events.list(eventQuery)),
    }),
  )
  const comments: Loaded<readonly LeaveComment[]> = loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveComments, query],
      queryFn: () => unwrap(data.repositories.leave_comments.list(query)),
      enabled: written,
    }),
  )
  return useMemo((): Loaded<readonly ThreadEntry[]> => {
    if (events.status !== 'ready') return events
    if (!written) return { status: 'ready', value: leaveThread(events.value, []) }
    if (comments.status !== 'ready') return comments
    return { status: 'ready', value: leaveThread(events.value, comments.value) }
  }, [events, comments, written])
}

// ---------------------------------------------------------------------- hints

/**
 * What the actor may do with this leave now (OI-024): the steps its status allows, each with the permission the
 * command checks, plus editing and commenting. A hint: the command decides again.
 */
export function useLeaveActions(leave: Leave) {
  const { time } = usePorts()
  const written = useFeature(FEATURE_IDS.leaveComments)
  const actor = useActor()
  const organization = useCurrentOrganization()
  const soldier = useLeaveSoldier(leave)
  const steps = useMemo(
    () =>
      actor === null
        ? new Map<LeaveTransition, PermissionCheck['permission']>()
        : leaveSteps(leave, actor.soldier_id, time.now(), soldier),
    [leave, actor, time, soldier],
  )
  const checks = useMemo(
    () => [
      ...[...steps.values()].map((permission) => checkOn(permission, leave.soldier_id)),
      checkOn(EDIT_PERMISSION, leave.soldier_id),
      checkOn(LEAVE_PERMISSIONS.approve, leave.soldier_id),
      checkOn(LEAVE_PERMISSIONS.create, leave.soldier_id),
      checkOn(COMMENT_PERMISSIONS.shared.create, leave.soldier_id),
      checkOn(COMMENT_PERMISSIONS.internal.create, leave.soldier_id),
    ],
    [steps, leave.soldier_id],
  )
  const can = useCan(checks)
  return useMemo(() => {
    const step = (transition: LeaveTransition) => {
      const permission = steps.get(transition)
      return permission !== undefined && can(checkOn(permission, leave.soldier_id))
    }
    const mayApprove = can(checkOn(LEAVE_PERMISSIONS.approve, leave.soldier_id))
    const policy = organization.status === 'ready' && organization.value !== null ? organization.value.settings.reschedule_policy : null
    return {
      approve: step('approve'),
      reject: step('reject'),
      /** A decline is stored at once by who can take it back, and asks first otherwise (D-529). */
      asksToDecline: !can(checkOn(LEAVE_PERMISSIONS.create, leave.soldier_id)),
      cancel: step('cancel'),
      reopen: step('reopen'),
      /** Only pending and approved leaves of a soldier who is not archived are edited (D-064, D-124). */
      edit: isEditable(leave, soldier) && can(checkOn(EDIT_PERMISSION, leave.soldier_id)),
      /** Nobody writes where comments are out of sight (D-526): a note beside a step would be read by no one. */
      comment: {
        shared: written && can(checkOn(COMMENT_PERMISSIONS.shared.create, leave.soldier_id)),
        internal: written && can(checkOn(COMMENT_PERMISSIONS.internal.create, leave.soldier_id)),
      },
      /** Whether sending these values returns the leave to pending. False while the policy is not known. */
      returnsToPending: (values: LeaveEditValues) =>
        actor !== null && policy !== null && editReturnsToPending(leave, values, policy, mayApprove, actor.soldier_id, time.now()),
    }
  }, [steps, can, leave, organization, actor, time, soldier, written])
}

/**
 * Which of the leaves the actor may do something with: approve, reject, cancel, reopen or edit (D-511, W3). A drawer
 * opens only for those. The soldiers of the leaves are live ones, as a board's are. A hint: the command decides again.
 */
export function useMayAct(leaves: readonly Leave[]): (leaveId: LeaveId) => boolean {
  const { time } = usePorts()
  const actor = useActor()
  const checks = useMemo(
    () =>
      new Map(
        leaves.map((leave) => [
          leave.id,
          actor === null ? [] : actingPermissions(leave, actor.soldier_id, time.now()).map((permission) => checkOn(permission, leave.soldier_id)),
        ]),
      ),
    [leaves, actor, time],
  )
  // Many leaves of one soldier ask the same: each question once.
  const all = useMemo(() => [...new Map([...checks.values()].flat().map((check) => [JSON.stringify(check), check])).values()], [checks])
  const can = useCan(all)
  return useCallback((leaveId) => (checks.get(leaveId) ?? []).some((check) => can(check)), [checks, can])
}

/** Whether the leave's soldier is archived, as far as the actor sees them (D-124). */
function useLeaveSoldier(leave: Leave): LeaveSoldierState {
  const soldiers = useSoldiersWithArchived()
  const archivedAt =
    soldiers.status === 'ready' ? (soldiers.value.find((soldier) => soldier.id === leave.soldier_id)?.archived_at ?? null) : null
  return useMemo(() => ({ archived_at: archivedAt }), [archivedAt])
}

// ------------------------------------------------------------------- commands

const AFTER_A_LEAVE_COMMAND = [QUERY_KEYS.leaves, QUERY_KEYS.leaveEvents, QUERY_KEYS.leaveComments, QUERY_KEYS.can]

/**
 * `leaves.transition` with an optimistic update (D-119): the leave shows its new status at once, in the drawer,
 * on the board and in the inbox, and a refusal takes it back. After any answer the stored rows are read again,
 * so a `stale_version` leaves the screen on what is stored.
 */
export function useLeaveTransition() {
  const { data, time } = usePorts()
  const actor = useActor()
  const client = useQueryClient()

  const mutation = useMutation({
    mutationFn: ({
      leave,
      transition,
      note,
      acknowledged,
    }: {
      leave: Leave
      transition: LeaveTransition
      note: string
      acknowledged: readonly AvailabilityRuleId[]
    }): Promise<Result<Leave>> => data.commands.leaves.transition(toTransitionInput(leave, transition, note, acknowledged)),
    onMutate: async ({ leave, transition }) => {
      await client.cancelQueries({ queryKey: QUERY_KEYS.leaves })
      const previous = cachedLeaves(client)
      const next = actor === null ? null : leaveAfterStep(leave, transition, actor.soldier_id, time.now())
      if (next !== null) showLeave(client, next)
      return { previous }
    },
    onSettled: async (result, _error, _input, context) => {
      if (result?.ok !== true && context !== undefined) restoreLeaves(client, context.previous)
      await Promise.all(AFTER_A_LEAVE_COMMAND.map((queryKey) => client.invalidateQueries({ queryKey })))
    },
  })
  return {
    /** `acknowledged` are the soft rules the actor agreed to break, sent again after the dialog (D-047, D-142). */
    run: (leave: Leave, transition: LeaveTransition, note = '', acknowledged: readonly AvailabilityRuleId[] = []) =>
      mutation.mutateAsync({ leave, transition, note, acknowledged }),
    isPending: mutation.isPending,
  }
}

/**
 * The edit form's one command (D-123): the dates and the details in one `leaves.update`, so the edit is saved whole
 * or not at all. Nothing changed answers the leave as it is.
 */
export function useEditLeave() {
  const { data } = usePorts()
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: async ({
      leave,
      values,
      acknowledged,
    }: {
      leave: Leave
      values: LeaveEditValues & WithProperties
      acknowledged: readonly AvailabilityRuleId[]
    }): Promise<Result<Leave>> => {
      const input = toUpdateLeaveInput(leave, values, acknowledged)
      const unchanged: Result<Leave> = { ok: true, value: leave }
      return input === null ? unchanged : data.commands.leaves.update(input)
    },
    onSettled: () => Promise.all(AFTER_A_LEAVE_COMMAND.map((queryKey) => client.invalidateQueries({ queryKey }))),
  })
  return {
    /** `acknowledged` are the soft rules the actor agreed to break, sent again after the dialog (D-047, D-142). */
    run: (leave: Leave, values: LeaveEditValues & WithProperties, acknowledged: readonly AvailabilityRuleId[] = []) =>
      mutation.mutateAsync({ leave, values, acknowledged }),
    isPending: mutation.isPending,
  }
}

/** Writing in a leave's thread (D-118). Only the author's own comments take `edit` and `archive`. */
export function useLeaveCommentCommands(leaveId: LeaveId) {
  const { data } = usePorts()
  const comments = data.commands.leave_comments
  const keys = [QUERY_KEYS.leaveComments]
  const add = useCommand(keys, ({ body, visibility }: { body: string; visibility: CommentVisibility }) =>
    comments.add({ id: LeaveCommentId.parse(crypto.randomUUID()), leave_id: leaveId, body, visibility }),
  )
  const edit = useCommand(keys, ({ comment, body }: { comment: LeaveComment; body: string }) => comments.edit({ id: comment.id, body }))
  const archive = useCommand(keys, (comment: LeaveComment) => comments.archive({ id: comment.id }))
  return { add, edit, archive }
}

/** Whether a comment is the actor's own, so its menu shows (D-118). */
export function useIsOwnComment(): (comment: LeaveComment) => boolean {
  const actor = useActor()
  return useMemo(() => (comment: LeaveComment) => actor !== null && comment.author_id === actor.soldier_id, [actor])
}

// ---------------------------------------------------------------------- inbox

/** The pending leaves the actor may approve, whatever their dates, the earliest first (D-120). */
export function usePendingRequests(): Loaded<readonly Leave[]> {
  const { data } = usePorts()
  const pending: Loaded<readonly Leave[]> = loaded(
    useQuery({
      queryKey: leaveListKey(PENDING_QUERY),
      queryFn: () => unwrap(data.repositories.leaves.list(PENDING_QUERY)),
    }),
  )
  // An answer that can still be taken back keeps its place among them (D-529).
  const given = useGivenAnswers()
  const leaves = useMemo(() => withAsked(pending.status === 'ready' ? pending.value : NO_LEAVES, given, null), [pending, given])
  const checks = useMemo(
    () => [...new Set(leaves.map((leave) => leave.soldier_id))].map((soldierId) => checkOn(LEAVE_PERMISSIONS.approve, soldierId)),
    [leaves],
  )
  const can = useCan(checks)
  return useMemo((): Loaded<readonly Leave[]> => {
    if (pending.status !== 'ready') return pending
    return { status: 'ready', value: pendingRequests(leaves, (soldierId) => can(checkOn(LEAVE_PERMISSIONS.approve, soldierId))) }
  }, [pending, leaves, can])
}

/** The rejected and cancelled leaves the actor sees near today, the last changed first (D-120, D-205). */
export function useClosedLeaves(): Loaded<readonly Leave[]> {
  const { data } = usePorts()
  const today = useToday()
  const query = today === null ? null : closedQuery(today)
  const closed: Loaded<readonly Leave[]> = loaded(
    useQuery({
      queryKey: query === null ? [...QUERY_KEYS.leaves, { statuses: null }] : leaveListKey(query),
      queryFn: (): Promise<readonly Leave[]> =>
        query === null ? Promise.resolve(NO_LEAVES) : unwrap(data.repositories.leaves.list(query)),
      enabled: query !== null,
    }),
  )
  return useMemo((): Loaded<readonly Leave[]> => {
    if (today === null) return { status: 'loading' }
    if (closed.status !== 'ready') return closed
    return { status: 'ready', value: closedLeaves(closed.value) }
  }, [closed, today])
}

const NO_LEAVES: readonly never[] = []

// ---------------------------------------------------------------- my requests

/**
 * What "my requests" offers the actor on their own soldier (D-167): NULL when the actor is not linked. `approve` is
 * whether they may approve their own requests: who the "approve now" switch is for (D-121, D-299).
 */
export function useMyLeavesAccess(): {
  readonly view: boolean
  readonly create: boolean
  readonly approve: boolean
  /** Whether the answers are in: until then each reads `false`, and nothing should be closed for it (D-488). */
  readonly known: boolean
} | null {
  const actor = useActor()
  const checks = useMemo(
    () =>
      actor === null
        ? []
        : [
            checkOn(LEAVE_PERMISSIONS.view, actor.soldier_id),
            checkOn(LEAVE_PERMISSIONS.create, actor.soldier_id),
            checkOn(LEAVE_PERMISSIONS.approve, actor.soldier_id),
          ],
    [actor],
  )
  const { can, known } = useCanAnswers(checks)
  const [view, create, approve] = checks
  if (view === undefined || create === undefined || approve === undefined) return null
  return { view: can(view), create: can(create), approve: can(approve), known: checks.every(known) }
}

/** Every leave of one soldier, whatever became of it, as far as the actor reads them; none without a soldier. */
export function useLeaveRowsOf(soldierId: SoldierId | null): Loaded<readonly Leave[]> {
  const { data } = usePorts()
  const query = soldierId === null ? null : myLeavesQuery(soldierId)
  return loaded(
    useQuery({
      queryKey: query === null ? [...QUERY_KEYS.leaves, { soldier_ids: null }] : leaveListKey(query),
      queryFn: (): Promise<readonly Leave[]> =>
        query === null ? Promise.resolve(NO_LEAVES) : unwrap(data.repositories.leaves.list(query)),
      enabled: query !== null,
    }),
  )
}

/** Every leave of the actor's own soldier; one list behind "my requests", "my next days" and the updates. */
export function useMyLeaveRows(): Loaded<readonly Leave[]> {
  return useLeaveRowsOf(useActor()?.soldier_id ?? null)
}

/** The actor's own leaves, open and history (D-167). Today is the organization's day. */
export function useMyLeaves(): Loaded<MyLeaves> {
  const today = useToday()
  const leaves = useMyLeaveRows()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  return useMemo((): Loaded<MyLeaves> => {
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (groups.status !== 'ready') return groups
    if (today === null) return { status: 'loading' }
    const typeOf = new Map(types.value.map((type) => [type.id, type]))
    return { status: 'ready', value: myLeaveGroups(leaves.value, today, (typeId) => !isRotationLeaveType(typeOf.get(typeId), groups.value)) }
  }, [leaves, types, groups, today])
}

/** The actor's next days, in or out (D-265); NULL when the actor is not linked. */
export function useMyNextDays(): Loaded<readonly SoldierDay[]> | null {
  const actor = useActor()
  const today = useToday()
  const leaves = useMyLeaveRows()
  const types = useLeaveTypes()
  const soldierId = actor?.soldier_id ?? null
  return useMemo((): Loaded<readonly SoldierDay[]> | null => {
    if (soldierId === null) return null
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (today === null) return { status: 'loading' }
    return { status: 'ready', value: myNextDays(soldierId, leaves.value, types.value, today) }
  }, [soldierId, leaves, types, today])
}

/** The actor's own days from a day on, for their strip and month (D-454); NULL when the actor is not linked. */
export function useMyDays(from: CalendarDate | null, count: number): Loaded<readonly MyDay[]> | null {
  const actor = useActor()
  const leaves = useMyLeaveRows()
  const types = useLeaveTypes()
  const soldierId = actor?.soldier_id ?? null
  return useMemo((): Loaded<readonly MyDay[]> | null => {
    if (soldierId === null) return null
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (from === null) return { status: 'loading' }
    return { status: 'ready', value: myDays(soldierId, leaves.value, types.value, from, count) }
  }, [soldierId, leaves, types, from, count])
}

/** The rotation "הסבב שלי" counts, and the actor's figures over it. */
export interface MyRotation {
  readonly rotation: Deployment
  readonly figures: MyRotationFigures
  /** The same rotation as a calendar of the soldier's own days (D-533). */
  readonly round: MyRound
}

/**
 * The rotation of "הסבב שלי" (D-350): the one the soldier serves in today, else the next one they will serve in, else
 * the last one they served in. NULL with none: no rotation, or no read of their own memberships.
 */
export function myRotationOf(
  rotations: readonly Deployment[],
  membership: RotationMembership,
  soldierId: Leave['soldier_id'],
  today: CalendarDate,
): { readonly rotation: Deployment; readonly served: readonly DateSpan[] } | null {
  const served = rotations
    .filter((rotation) => rotation.archived_at === null)
    .map((rotation) => ({ rotation, served: membership.daysOf(rotation, soldierId) }))
    .filter((item) => item.served.length > 0)
  const current = served.find((item) => item.served.some((span) => spanCovers(span, today)))
  if (current !== undefined) return current
  const firstDay = (item: (typeof served)[number]): CalendarDate => item.served[0]?.valid_from ?? item.rotation.start_date
  const next = served
    .filter((item) => compareDates(firstDay(item), today) > 0)
    .sort((a, b) => compareDates(firstDay(a), firstDay(b)))[0]
  if (next !== undefined) return next
  const lastDay = (item: (typeof served)[number]): CalendarDate => item.served.at(-1)?.valid_to ?? item.rotation.end_date ?? today
  return served.sort((a, b) => compareDates(lastDay(b), lastDay(a)))[0] ?? null
}

/**
 * "הסבב שלי" (D-350): the actor's own figures over their rotation, from their own leaves and memberships only (P-4).
 * NULL when the actor is not linked or serves in no rotation they can read; the section is then not drawn (D-076).
 */
export function useMyRotation(): Loaded<MyRotation> | null {
  const actor = useActor()
  const today = useToday()
  const leaves = useMyLeaveRows()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const deployments = useDeployments()
  const membership = useLoadedRotationMembership()
  const soldierId = actor?.soldier_id ?? null
  return useMemo((): Loaded<MyRotation> | null => {
    if (soldierId === null) return null
    // A failed read shows as one, never as serving in no rotation.
    if (deployments.status === 'failed') return deployments
    if (membership.status === 'failed') return membership
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (groups.status !== 'ready') return groups
    if (deployments.status !== 'ready' || membership.status !== 'ready' || today === null) return { status: 'loading' }
    const chosen = myRotationOf(deployments.value, membership.value, soldierId, today)
    if (chosen === null) return null
    const { rotation, served } = chosen
    const typeOf = new Map(types.value.map((type) => [type.id, type]))
    const homeLeaves = leaves.value.filter(
      (leave) =>
        leave.status === LeaveStatus.enum.approved &&
        effectiveEffect(leave, typeOf.get(leave.leave_type_id)) === AvailabilityEffect.enum.unavailable,
    )
    // A request of the rotation is one whose days meet the rotation's (D-350).
    const inRotation = leaves.value.filter(
      (leave) =>
        compareDates(leave.end_date, rotation.start_date) >= 0 &&
        (rotation.end_date === null || compareDates(leave.start_date, rotation.end_date) <= 0),
    )
    const figures = myRotationFigures({
      rotation,
      served,
      today,
      homeLeaves,
      leaves: inRotation,
      isRequestType: (typeId) => !isRotationLeaveType(typeOf.get(typeId), groups.value),
    })
    const round = myRound({ soldierId, leaves: leaves.value, types: types.value, served, today })
    return { status: 'ready', value: { rotation, figures, round } }
  }, [soldierId, deployments, membership, leaves, types, groups, today])
}

/** One soldier's calendar (D-536): what is written in its days, and each day of their round as the board tells it. */
export interface SoldierCalendar {
  readonly events: readonly CalendarEvent[]
  /** The days of the round, by date; a day outside it is absent. */
  readonly days: ReadonlyMap<CalendarDate, RoundDay>
}

const NO_CALENDAR_DAYS: ReadonlyMap<CalendarDate, RoundDay> = new Map()

/** The days of a round, by date. */
export function roundDays(round: MyRound): ReadonlyMap<CalendarDate, RoundDay> {
  return new Map(
    round.months.flatMap(({ weeks }) => weeks.flatMap((week) => week.flatMap((day) => (day === null || day.kind === 'outside' ? [] : [[day.date, day] as const])))),
  )
}

/** The calendar of one soldier the actor reads, themself included. With no round to read, its events alone. */
export function useSoldierCalendar(soldierId: SoldierId | null): Loaded<SoldierCalendar> {
  const today = useToday()
  const leaves = useLeaveRowsOf(soldierId)
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const deployments = useDeployments()
  const membership = useLoadedRotationMembership()
  return useMemo((): Loaded<SoldierCalendar> => {
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (groups.status !== 'ready') return groups
    if (deployments.status === 'loading' || membership.status === 'loading' || today === null) return { status: 'loading' }
    const chosen =
      soldierId === null || deployments.status !== 'ready' || membership.status !== 'ready' ? null : myRotationOf(deployments.value, membership.value, soldierId, today)
    const days =
      soldierId === null || chosen === null
        ? NO_CALENDAR_DAYS
        : roundDays(myRound({ soldierId, leaves: leaves.value, types: types.value, served: chosen.served, today }))
    return { status: 'ready', value: { events: calendarEvents(leaves.value, types.value, groups.value), days } }
  }, [soldierId, leaves, types, groups, deployments, membership, today])
}
