import {
  AskedChange,
  IssueCode,
  LeaveStatus,
  type CalendarDate,
  type ChangeAnswer,
  type Issue,
  type Leave,
  type LeaveEvent,
  type Permission,
  type SoldierId,
  type Timestamp,
} from '@contracts'
import { compareDates } from '../time'
import { LEAVE_PERMISSIONS, type LeaveReviewState, type LeaveWorkflowEvent } from './workflow'

// A change a soldier asks for on a leave of their own that was approved (D-557). The leave stays approved on its own days
// until an approver answers: approved, it moves to the days asked for; declined, or taken back, nothing of it changes.
// Pure: the data layer checks the permissions, writes the columns and appends the event.

type Dates = Pick<Leave, 'start_date' | 'end_date'>

/** What a change is decided by: the leave, its review and its days, whose it is, and what was asked for already. */
export type LeaveInChange = LeaveReviewState & Dates & Pick<Leave, 'soldier_id' | 'asked_change'>

export interface LeaveChangeStep {
  readonly allowed: true
  /** Every one must pass `can()` on the leave's soldier, or the command is `forbidden`. */
  readonly permissions: readonly Permission[]
  /** The columns the step writes, and no others. */
  readonly next: Pick<Leave, 'asked_change'> & Partial<Dates & Pick<Leave, 'reviewed_by' | 'reviewed_at'>>
  readonly event: LeaveWorkflowEvent
  readonly changes: LeaveEvent['changes']
}

export type LeaveChangePlan = LeaveChangeStep | { readonly allowed: false; readonly issues: Issue[] }

/** The status stays as it is at every one of these steps. */
const ASKED: LeaveWorkflowEvent = { event_type: 'updated', from_status: null, to_status: null }
const MOVED: LeaveWorkflowEvent = { event_type: 'rescheduled', from_status: null, to_status: null }

const daysOf = ({ start_date, end_date }: Dates): AskedChange => ({ start_date, end_date })
const sameDays = (a: Dates, b: Dates) => a.start_date === b.start_date && a.end_date === b.end_date

function refused(code: IssueCode, path: Issue['path']): LeaveChangePlan {
  return { allowed: false, issues: [{ path, code }] }
}

/** Whether a change may be asked for now: one's own leave, approved, whose last day has not passed. */
export function mayAskChange(leave: Pick<LeaveInChange, 'status' | 'soldier_id' | 'end_date'>, actorId: SoldierId, today: CalendarDate): boolean {
  return leave.status === LeaveStatus.enum.approved && leave.soldier_id === actorId && compareDates(leave.end_date, today) >= 0
}

/** Who may ask for a leave may ask for other days on one they got. Asked again, the later days take the place of the first. */
export function planChangeAsk(leave: LeaveInChange, dates: Dates, actorId: SoldierId, today: CalendarDate): LeaveChangePlan {
  if (!mayAskChange(leave, actorId, today)) return refused(IssueCode.enum.invalid_transition, [])
  const asked = daysOf(dates)
  if (sameDays(leave, asked) || (leave.asked_change !== null && sameDays(leave.asked_change, asked))) return refused(IssueCode.enum.no_changes, [])
  return {
    allowed: true,
    permissions: [LEAVE_PERMISSIONS.create],
    next: { asked_change: asked },
    event: ASKED,
    changes: { asked_change: { before: leave.asked_change, after: asked } },
  }
}

/** An approver's answer, or its asker's taking back. An approval makes the actor the leave's reviewer, as any does. */
export function planChangeAnswer(leave: LeaveInChange, answer: ChangeAnswer, actorId: SoldierId, now: Timestamp): LeaveChangePlan {
  const asked = leave.asked_change
  if (asked === null || (answer === 'withdraw' && leave.soldier_id !== actorId)) return refused(IssueCode.enum.invalid_transition, ['answer'])
  const over = { asked_change: { before: asked, after: null } }
  if (answer !== 'approve') {
    const permission = answer === 'withdraw' ? LEAVE_PERMISSIONS.create : LEAVE_PERMISSIONS.approve
    return { allowed: true, permissions: [permission], next: { asked_change: null }, event: ASKED, changes: over }
  }
  return {
    allowed: true,
    permissions: [LEAVE_PERMISSIONS.approve],
    next: { asked_change: null, ...daysOf(asked), reviewed_by: actorId, reviewed_at: now },
    event: MOVED,
    // Both days, also one that stays: the event tells by them that these are the days that were asked for.
    changes: {
      ...over,
      start_date: { before: leave.start_date, after: asked.start_date },
      end_date: { before: leave.end_date, after: asked.end_date },
    },
  }
}

/** A request that nobody answered yet, or an approved leave with a change asked for. */
export function waitsForAnswer(leave: Pick<Leave, 'status' | 'asked_change'>): boolean {
  return leave.status === LeaveStatus.enum.pending || leave.asked_change !== null
}

/** What was asked for is over once the leave itself moves or changes what it is (`isMaterialLeaveUpdate`). */
export function askedChangeAfterEdit(leave: Pick<Leave, 'asked_change'>, material: boolean): AskedChange | null {
  return material ? null : leave.asked_change
}

/** What an event says about a change that was asked for; NULL when it is about something else. */
export type ChangeStep = 'asked' | 'approved' | 'declined' | 'withdrawn'

export function changeStepOf(event: Pick<LeaveEvent, 'actor_id' | 'event_type' | 'to_status' | 'changes'>, soldierId: SoldierId): ChangeStep | null {
  const change = event.changes['asked_change']
  if (change === undefined) return null
  if (change.after !== null) return 'asked'
  if (event.event_type === ASKED.event_type) return event.actor_id === soldierId ? 'withdrawn' : 'declined'
  const before = AskedChange.safeParse(change.before)
  const moved = before.success && event.changes['start_date']?.after === before.data.start_date && event.changes['end_date']?.after === before.data.end_date
  // Days that sent the leave back to wait for an answer are no approval of them.
  return moved && event.to_status !== LeaveStatus.enum.pending ? 'approved' : null
}
