import {
  CommentVisibility,
  LeaveStatus,
  NotificationKind,
  NotificationPace,
  PushOutcome,
  type CalendarDate,
  type Leave,
  type LeaveComment,
  type LeaveEvent,
  type LeaveEventType,
  type LeaveId,
  type PushPayload,
  type SoldierId,
  type Timestamp,
} from '@contracts'
import { changeStepOf, waitsForAnswer } from '../leaves'
import { holdersOf, soldierTarget, type PolicyContext } from '../policy'
import { addDays, compareDates, hourIn, todayIn } from '../time'

// Who gets a push for one committed command (D-355): pure, over what the command wrote and the committed snapshot's
// policy. One push per recipient and kind, however many leaves the command touched.

/** What a push is decided by, of a leave. */
export type WaitingLeave = Pick<Leave, 'id' | 'soldier_id' | 'start_date' | 'end_date' | 'status' | 'asked_change'>

/**
 * Which kinds a soldier hears of, by what they saved (D-358). Where the kinds are not chosen apart (D-589), whoever has
 * notifications on hears of both, whatever was saved before.
 */
export function heardKinds(saved: Readonly<Record<NotificationKind, boolean>>, perKind: boolean): Readonly<Record<NotificationKind, boolean>> {
  return perKind ? saved : { my_request: true, awaiting_me: true }
}

/** What one command wrote that may be news: its new events and comments, and the leaves they are on. */
export interface PushCommandEffect {
  readonly actorId: SoldierId
  readonly leaves: ReadonlyMap<LeaveId, WaitingLeave>
  /** The turns of a rotation among them (D-573). */
  readonly turns: ReadonlySet<LeaveId>
  readonly events: readonly LeaveEvent[]
  readonly comments: readonly LeaveComment[]
}

export interface PushAudience {
  readonly policy: PolicyContext
  /** The soldier's own choice for the kind (D-358). */
  readonly wants: (soldierId: SoldierId, kind: NotificationKind) => boolean
  /** When they hear of a request awaiting their approval (D-571). */
  readonly paceOf: (soldierId: SoldierId) => NotificationPace
  /** A leave that starts within this many days from today is told at once (D-571). */
  readonly soonDays: number
  /** Soldiers with at least one subscription. */
  readonly subscribed: ReadonlySet<SoldierId>
}

export type PushRecipient =
  | {
      readonly soldier_id: SoldierId
      readonly kind: typeof NotificationKind.enum.my_request
      /** What happened to the first leave. */
      readonly outcome: PushOutcome
      /** The leaves of the command for this recipient, in the order written; the push describes the first. */
      readonly leave_ids: readonly LeaveId[]
    }
  | {
      readonly soldier_id: SoldierId
      readonly kind: typeof NotificationKind.enum.awaiting_me
      readonly leave_ids: readonly LeaveId[]
    }

/** The events that tell the leave's soldier something; a details-only `updated` does not (D-355). */
const OUTCOME_OF_EVENT: Readonly<Partial<Record<LeaveEventType, PushOutcome>>> = {
  approved: PushOutcome.enum.approved,
  rejected: PushOutcome.enum.rejected,
  cancelled: PushOutcome.enum.cancelled,
  reopened: PushOutcome.enum.reopened,
  rescheduled: PushOutcome.enum.rescheduled,
}

/** The outcome of an answer to a change the soldier asked for (D-557). */
const OUTCOME_OF_CHANGE = { approved: PushOutcome.enum.change_approved, declined: PushOutcome.enum.change_declined } as const

/** The first day of what waits: of the leave, or of the days asked for when they come before (D-557). */
function firstDayOf({ start_date: start, asked_change: asked }: WaitingLeave): CalendarDate {
  return asked !== null && compareDates(asked.start_date, start) < 0 ? asked.start_date : start
}

const APPROVE = { resource: 'leaves', action: 'approve' } as const

export function pushRecipients(effect: PushCommandEffect, audience: PushAudience): PushRecipient[] {
  const mine = new Map<SoldierId, { outcome: PushOutcome; leave_ids: LeaveId[] }>()
  const awaiting = new Map<SoldierId, LeaveId[]>()
  const approversOf = new Map<SoldierId, SoldierId[]>()

  const tell = (soldierId: SoldierId, leaveId: LeaveId, outcome: PushOutcome) => {
    if (soldierId === effect.actorId) return
    const entry = mine.get(soldierId)
    if (entry === undefined) mine.set(soldierId, { outcome, leave_ids: [leaveId] })
    else if (!entry.leave_ids.includes(leaveId)) entry.leave_ids.push(leaveId)
  }
  const ask = (leave: WaitingLeave) => {
    let approvers = approversOf.get(leave.soldier_id)
    if (approvers === undefined) {
      approvers = holdersOf(audience.policy, APPROVE, soldierTarget(leave.soldier_id))
      approversOf.set(leave.soldier_id, approvers)
    }
    for (const approver of approvers) {
      if (approver === effect.actorId || approver === leave.soldier_id) continue
      const leaveIds = awaiting.get(approver)
      if (leaveIds === undefined) awaiting.set(approver, [leave.id])
      else if (!leaveIds.includes(leave.id)) leaveIds.push(leave.id)
    }
  }

  for (const event of effect.events) {
    const leave = effect.leaves.get(event.leave_id)
    if (leave === undefined || event.actor_id !== effect.actorId) continue
    if (event.event_type === 'created') {
      if (event.to_status === LeaveStatus.enum.pending) ask(leave)
      // A rotation is put in turn by turn: its turns are read in the app, and only a change of one is news (D-573).
      else if (event.to_status === LeaveStatus.enum.approved && !effect.turns.has(leave.id)) tell(leave.soldier_id, leave.id, PushOutcome.enum.created)
      continue
    }
    // A change that was asked for waits as a request does; taken back, it is no news.
    const step = changeStepOf(event, leave.soldier_id)
    if (step === 'asked') {
      ask(leave)
      continue
    }
    const outcome = step === 'approved' || step === 'declined' ? OUTCOME_OF_CHANGE[step] : OUTCOME_OF_EVENT[event.event_type]
    if (outcome !== undefined) tell(leave.soldier_id, leave.id, outcome)
  }
  // A new comment only: an edit or an archive of one is not news (D-355).
  for (const comment of effect.comments) {
    const leave = effect.leaves.get(comment.leave_id)
    if (leave === undefined || comment.author_id !== effect.actorId) continue
    if (comment.visibility !== CommentVisibility.enum.shared || comment.edited_at !== null || comment.archived_at !== null) continue
    tell(leave.soldier_id, leave.id, PushOutcome.enum.comment)
  }

  const recipients: PushRecipient[] = []
  for (const [soldierId, entry] of mine) {
    if (reaches(audience, soldierId, NotificationKind.enum.my_request))
      recipients.push({ soldier_id: soldierId, kind: NotificationKind.enum.my_request, ...entry })
  }
  const lastSoonDay = addDays(audience.policy.clock.today, audience.soonDays)
  const isSoon = (leaveId: LeaveId) => {
    const leave = effect.leaves.get(leaveId)
    return leave !== undefined && compareDates(firstDayOf(leave), lastSoonDay) <= 0
  }
  for (const [soldierId, leaveIds] of awaiting) {
    if (!reaches(audience, soldierId, NotificationKind.enum.awaiting_me)) continue
    // What starts later waits for the day's summary, unless they chose to hear of every one (D-571).
    const now = audience.paceOf(soldierId) === NotificationPace.enum.each ? leaveIds : leaveIds.filter(isSoon)
    if (now.length > 0) recipients.push({ soldier_id: soldierId, kind: NotificationKind.enum.awaiting_me, leave_ids: now })
  }
  return recipients
}

function reaches({ subscribed, wants }: PushAudience, soldierId: SoldierId, kind: NotificationKind): boolean {
  return subscribed.has(soldierId) && wants(soldierId, kind)
}

/**
 * The day's summary (D-572): what still waits for an answer, to everyone who may give it and hears of it once a day. Who has
 * nothing waiting gets none. The nearest leave first: the push describes it.
 */
export function summaryRecipients(leaves: readonly WaitingLeave[], audience: PushAudience): PushRecipient[] {
  const waiting = leaves.filter(waitsForAnswer).toSorted((a, b) => compareDates(firstDayOf(a), firstDayOf(b)))
  const of = new Map<SoldierId, LeaveId[]>()
  const approversOf = new Map<SoldierId, SoldierId[]>()
  for (const leave of waiting) {
    const approvers = approversOf.get(leave.soldier_id) ?? holdersOf(audience.policy, APPROVE, soldierTarget(leave.soldier_id))
    approversOf.set(leave.soldier_id, approvers)
    for (const approver of approvers) {
      if (approver === leave.soldier_id || audience.paceOf(approver) !== NotificationPace.enum.dynamic) continue
      if (!reaches(audience, approver, NotificationKind.enum.awaiting_me)) continue
      of.set(approver, [...(of.get(approver) ?? []), leave.id])
    }
  }
  return [...of].map(([soldierId, leaveIds]) => ({ soldier_id: soldierId, kind: NotificationKind.enum.awaiting_me, leave_ids: leaveIds }))
}

export interface SummaryTime {
  readonly timezone: string
  readonly now: Timestamp
  /** The hour of the day the summary goes out at. */
  readonly hour: number
  /** For how many hours a summary that did not go out may still go. */
  readonly windowHours: number
}

/** The day whose summary is due at this moment, in the organization's own time; NULL at any other hour (D-572). */
export function summaryDue({ timezone, now, hour, windowHours }: SummaryTime): CalendarDate | null {
  const at = hourIn(timezone, now)
  return at >= hour && at < hour + windowHours ? todayIn(timezone, now) : null
}

/** The push for one recipient, about the first of its leaves (D-357). `soldierName` is that leave's soldier's. */
export function pushPayloadOf(
  recipient: PushRecipient,
  leave: Pick<Leave, 'id' | 'start_date' | 'end_date' | 'asked_change'>,
  soldierName: string,
): PushPayload {
  // Who answers is told the days that were asked for, and not the ones already approved (D-557).
  const days = (recipient.kind === NotificationKind.enum.awaiting_me ? leave.asked_change : null) ?? leave
  const common = {
    leave_id: leave.id,
    count: recipient.leave_ids.length,
    start_date: days.start_date,
    end_date: days.end_date,
  }
  return recipient.kind === NotificationKind.enum.my_request
    ? { kind: recipient.kind, outcome: recipient.outcome, ...common }
    : { kind: recipient.kind, soldier_name: soldierName, ...common }
}
