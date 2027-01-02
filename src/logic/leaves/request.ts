import { LEAVE_BATCH, LEAVE_SHEET, LEAVE_REQUEST } from '@config'
import {
  AvailabilityEffect,
  CreateLeavesForSoldiersInput,
  IssueCode,
  LeaveId,
  type AvailabilityRuleId,
  type CalendarDate,
  type DeploymentId,
  type Issue,
  type Leave,
  type LeaveType,
  type LeaveTypeGroup,
  type LeaveTypeId,
  type SoldierId,
} from '@contracts'
import { addDays, compareDates, daysBetween, leaveReasonIssues, optionalText } from '@domain'
import type { NewLeaveDraft } from '../view-state/draft'
import type { DaySelection } from './calendar'
import { isRotationLeave, orderedLeaveTypes } from './leaveTypes'
import type { RequestRotation } from './rotation'

// The one request form (D-544): what is asked, for whom, and on which days, once or again and again. A soldier fills it for
// themself and a commander for one soldier or for many; it is the same request. A recurring one is stored as its leaves
// (D-019), and a request is never a round: a turn at home is planned with the rotation (D-270). Pure.

/** What may be asked for: a live type that takes its soldier away, and is no turn at home. In the form's order. */
export function requestTypes(groups: readonly LeaveTypeGroup[], types: readonly LeaveType[]): LeaveType[] {
  return orderedLeaveTypes(groups, types).filter((type) => type.availability_effect === AvailabilityEffect.enum.unavailable && !isRotationLeave(type, groups))
}

/** The types the unit asks for most first; those asked for equally keep their order. */
export function commonFirst(types: readonly LeaveType[], leaves: Iterable<Pick<Leave, 'id' | 'leave_type_id'>>): LeaveType[] {
  const counted = new Map<LeaveTypeId, Set<LeaveId>>()
  for (const leave of leaves) {
    const own = counted.get(leave.leave_type_id)
    if (own === undefined) counted.set(leave.leave_type_id, new Set([leave.id]))
    else own.add(leave.id)
  }
  const uses = (type: LeaveType) => counted.get(type.id)?.size ?? 0
  return types.toSorted((a, b) => uses(b) - uses(a))
}

/** How a request comes back: every week, or every so many days. */
export type RequestRhythm = 'week' | 'days'

export interface RequestValues {
  readonly soldier_ids: readonly SoldierId[]
  readonly leave_type_id: LeaveTypeId | null
  readonly start: CalendarDate
  /** NULL until it is chosen: the request is then of one day. */
  readonly end: CalendarDate | null
  readonly reason: string
  readonly repeats: boolean
  readonly rhythm: RequestRhythm
  readonly every_days: number
  /** The day it comes back until; NULL is the end of each soldier's own round. */
  readonly until: CalendarDate | null
}

export function newRequest(soldierIds: readonly SoldierId[], typeId: LeaveTypeId | null, days: { readonly start: CalendarDate; readonly end: CalendarDate | null }): RequestValues {
  return {
    soldier_ids: soldierIds,
    leave_type_id: typeId,
    start: days.start,
    end: days.end === days.start ? null : days.end,
    reason: '',
    repeats: false,
    rhythm: 'week',
    every_days: LEAVE_SHEET.defaultEveryDays,
    until: null,
  }
}

/** Whom and when the form opens for: those the draft names, of whom may be asked for, or the reader who asks for themself alone. */
export function startedRequest(
  offer: {
    readonly today: CalendarDate
    readonly soldiers: readonly { readonly id: SoldierId }[]
    readonly selfOnly: boolean
    readonly self: SoldierId | null
    readonly types: readonly Pick<LeaveType, 'id'>[]
  },
  draft: NewLeaveDraft | null,
): RequestValues {
  const named = draft?.soldier_ids ?? (draft?.soldier_id === undefined ? [] : [draft.soldier_id])
  const offered = named.filter((id) => offer.soldiers.some((soldier) => soldier.id === id))
  const whom = offered.length === 0 && offer.selfOnly && offer.self !== null ? [offer.self] : offered
  return newRequest(whom, offer.types[0]?.id ?? null, { start: draft?.start_date ?? offer.today, end: draft?.end_date ?? null })
}

/** A request that was made, as the form shows it to change it. */
export function valuesOfLeave(leave: Pick<Leave, 'soldier_id' | 'leave_type_id' | 'start_date' | 'end_date' | 'reason'>): RequestValues {
  return { ...newRequest([leave.soldier_id], leave.leave_type_id, { start: leave.start_date, end: leave.end_date }), reason: leave.reason ?? '' }
}

/** The days it is asked for, the first time. */
export function requestSpan({ start, end }: Pick<RequestValues, 'start' | 'end'>): DaySelection {
  return { start, end: end ?? start }
}

/** The days it is asked for, and for whom: all but its words, which change with every letter. */
export type RequestDays = Omit<RequestValues, 'leave_type_id' | 'reason'>

const lengthOf = (values: RequestDays) => daysBetween(values.start, values.end ?? values.start) + 1

/** Whether it can come back every week: one longer than a week would run into itself. */
export function weekFits(values: RequestDays): boolean {
  return lengthOf(values) <= LEAVE_REQUEST.daysInWeek
}

/** Keeps a rhythm the days allow: a time is never asked to start before the one before it ends. */
function withRhythm(values: RequestValues): RequestValues {
  const rhythm = weekFits(values) ? values.rhythm : 'days'
  return { ...values, rhythm, every_days: Math.min(LEAVE_SHEET.maxEveryDays, Math.max(values.every_days, lengthOf(values))) }
}

export function withRepeats(values: RequestValues, repeats: boolean): RequestValues {
  return withRhythm({ ...values, repeats })
}

export function withRhythmOf(values: RequestValues, rhythm: RequestRhythm): RequestValues {
  return withRhythm({ ...values, rhythm })
}

/** A day more, or less, between one time and the next. */
export function steppedEvery(values: RequestValues, step: -1 | 1): RequestValues {
  return withRhythm({ ...values, every_days: values.every_days + step })
}

/** Which of its days the next press on the month chooses. */
export type RequestDayPart = 'start' | 'end' | 'until'

/** Whether a day may be chosen: none before `earliest`, and it does not come back until a day before it ends. */
export function allowsDay(values: RequestValues, part: RequestDayPart, day: CalendarDate, earliest: CalendarDate): boolean {
  return compareDates(day, part === 'until' ? requestSpan(values).end : earliest) >= 0
}

/**
 * A press on a day of the month: the first day, and then the last. A day before the first one starts over from it, as a
 * flight is booked.
 */
export function pressedDay(values: RequestValues, part: RequestDayPart, day: CalendarDate): { readonly values: RequestValues; readonly part: RequestDayPart } {
  if (part === 'until') return { values: { ...values, until: day }, part }
  // The day it comes back until stays while it is still ahead of them.
  const until = values.until !== null && compareDates(values.until, day) < 0 ? null : values.until
  if (part === 'start' || compareDates(day, values.start) < 0) return { values: withRhythm({ ...values, start: day, end: null, until }), part: 'end' }
  return { values: withRhythm({ ...values, end: day, until }), part: 'end' }
}

/** The last day a soldier serves in the round that holds the request; NULL with no round, or with one that has no end. */
export type RoundEndOf = (soldierId: SoldierId, span: DaySelection) => CalendarDate | null

/** The rotation of a soldier's days, as every request form picks it (D-216, D-220). */
export type RequestRotationOf = (soldierIds: readonly SoldierId[], dates: { readonly start_date: CalendarDate; readonly end_date: CalendarDate }) => RequestRotation

/** The day it comes back until, as the form says it: the one chosen, or the end of the round when it is one for everybody. */
export interface RequestUntil {
  /** NULL where there is none yet, or where each soldier's round ends on a day of its own. */
  readonly day: CalendarDate | null
  readonly roundEnd: boolean
}

export function requestUntil(values: RequestDays, roundEndOf: RoundEndOf): RequestUntil {
  if (values.until !== null) return { day: values.until, roundEnd: false }
  const ends = new Set(values.soldier_ids.map((id) => roundEndOf(id, requestSpan(values))))
  const [first = null] = ends
  return { day: ends.size === 1 ? first : null, roundEnd: ends.size > 0 && !ends.has(null) }
}

interface PlannedLeave {
  readonly soldier_id: SoldierId
  readonly start_date: CalendarDate
  readonly end_date: CalendarDate
}

/** Every time it is asked for, up to `until`: a time that would end after it is not asked for. */
function timesOf(values: RequestDays, until: CalendarDate | null): DaySelection[] {
  const first = requestSpan(values)
  if (!values.repeats || until === null) return [first]
  const every = values.rhythm === 'week' ? LEAVE_REQUEST.daysInWeek : values.every_days
  const length = lengthOf(values) - 1
  const times = [first]
  // Bounded past the limit, so the count's issue is still raised without walking an endless rhythm.
  for (let start = addDays(first.start, every); compareDates(addDays(start, length), until) <= 0 && times.length <= LEAVE_SHEET.maxLeaves; start = addDays(start, every)) {
    times.push({ start, end: addDays(start, length) })
  }
  return times
}

/** The days the month marks: every time it comes back, for the soldier whose round ends last. */
export function requestTimes(values: RequestDays, roundEndOf: RoundEndOf): DaySelection[] {
  const ends = values.until !== null ? [values.until] : values.soldier_ids.flatMap((id) => roundEndOf(id, requestSpan(values)) ?? [])
  return timesOf(values, ends.toSorted(compareDates).at(-1) ?? null)
}

/** The leaves a request becomes, and what stands in its way. Its words are judged apart (`requestIssues`): they change as they are typed. */
export interface RequestPlan {
  readonly leaves: readonly (PlannedLeave & { readonly deployment_id: DeploymentId | null })[]
  readonly issues: readonly Issue[]
}

export function requestPlan(values: RequestDays, rotationOf: RequestRotationOf, roundEndOf: RoundEndOf): RequestPlan {
  const issues = new Map<string, Issue>()
  const raise = (issue: Issue) => issues.set([...issue.path, issue.code].join('.'), issue)
  if (values.soldier_ids.length === 0) raise({ path: ['soldier_ids'], code: IssueCode.enum.required })
  const planned = values.soldier_ids.flatMap((soldierId) => {
    const until = values.until ?? roundEndOf(soldierId, requestSpan(values))
    if (values.repeats && until === null) raise({ path: ['until'], code: IssueCode.enum.required })
    const times = timesOf(values, until)
    if (times.length > LEAVE_SHEET.maxLeaves) raise({ path: ['until'], code: IssueCode.enum.too_big })
    return times.map(({ start, end }) => ({ soldier_id: soldierId, start_date: start, end_date: end }))
  })
  if (planned.length > LEAVE_BATCH.maxLeaves) raise({ path: [values.repeats ? 'until' : 'soldier_ids'], code: IssueCode.enum.too_big })
  if (issues.size > 0) return { leaves: [], issues: [...issues.values()] }
  const leaves = planned.map((leave) => {
    const rotation = rotationOf([leave.soldier_id], leave)
    for (const issue of rotation.issues) raise(issue.path[0] === 'soldier_id' ? { ...issue, path: ['soldier_ids'] } : { ...issue, path: ['start'] })
    return { ...leave, deployment_id: rotation.deployment_id }
  })
  return { leaves, issues: [...issues.values()] }
}

/** What its type and its words lack: a type, and a reason where the type asks for one (D-064). */
export function requestIssues(values: Pick<RequestValues, 'leave_type_id' | 'reason'>, type: Pick<LeaveType, 'requires_reason'> | null): Issue[] {
  if (type === null) return [{ path: ['leave_type_id'], code: IssueCode.enum.required }]
  return leaveReasonIssues(type, optionalText(values.reason))
}

export function toRequestInput(
  values: Pick<RequestValues, 'leave_type_id' | 'reason'>,
  plan: RequestPlan,
  asApproved: boolean,
  acknowledged: readonly AvailabilityRuleId[] = [],
): CreateLeavesForSoldiersInput {
  return CreateLeavesForSoldiersInput.parse({
    leaves: plan.leaves.map((leave) => ({
      ...leave,
      id: LeaveId.parse(crypto.randomUUID()),
      leave_type_id: values.leave_type_id,
      availability_effect_override: null,
      reason: optionalText(values.reason),
      properties: {},
    })),
    as_approved: asApproved,
    acknowledged_rule_ids: [...acknowledged],
  })
}
