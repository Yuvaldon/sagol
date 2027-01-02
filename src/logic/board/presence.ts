import type { CalendarDate, LeaveId, SoldierId } from '@contracts'
import { addDays, compareDates } from '@domain'
import type { LeaveDates } from '../timeline/editing'
import type { RoundMove } from '../leaves/move'
import type { NewLeaveDraft } from '../view-state/draft'
import type { BoardLeave } from './leaves'

// What a soldier's days are on the board, and what a press on one of them starts (D-511: G1, G6, R1, W3): the rules the
// drawing follows, apart from how it looks. A soldier is present unless an approved leave takes them away; an ordinary
// turn at home says nothing more than that; a leave with a reason, a request that waits and a duty are signed. Pure.

/**
 * Why some days carry a sign: an approved leave with a reason, a request that waits, days a waiting move of the round
 * gives back, and a duty, which keeps its soldier present.
 */
export type SignKind = 'reason' | 'waiting' | 'given_back' | 'duty'

/** Some days of a row that carry a sign, and the leave they belong to. */
export interface DaySign extends LeaveDates {
  readonly leave: BoardLeave
  readonly kind: SignKind
}

export interface RowPresence {
  /** The days the soldier is not present, by approved leaves; those that touch or overlap are one absence. */
  readonly absences: readonly LeaveDates[]
  /** By first day. */
  readonly signs: readonly DaySign[]
}

function takesAway(leave: BoardLeave): boolean {
  return leave.effect === 'unavailable'
}

function shared(a: LeaveDates, b: LeaveDates): LeaveDates | null {
  const start_date = a.start_date > b.start_date ? a.start_date : b.start_date
  const end_date = a.end_date < b.end_date ? a.end_date : b.end_date
  return start_date <= end_date ? { start_date, end_date } : null
}

/** The days of `dates` before and after `kept`. */
function without(dates: LeaveDates, kept: LeaveDates | null): LeaveDates[] {
  if (kept === null) return [dates]
  return [
    ...(dates.start_date < kept.start_date ? [{ start_date: dates.start_date, end_date: addDays(kept.start_date, -1) }] : []),
    ...(dates.end_date > kept.end_date ? [{ start_date: addDays(kept.end_date, 1), end_date: dates.end_date }] : []),
  ]
}

const byStart = (a: LeaveDates, b: LeaveDates) => compareDates(a.start_date, b.start_date) || compareDates(a.end_date, b.end_date)

function joined(absences: readonly LeaveDates[]): LeaveDates[] {
  const runs: LeaveDates[] = []
  for (const { start_date, end_date } of absences.toSorted(byStart)) {
    const last = runs.at(-1)
    if (last !== undefined && start_date <= addDays(last.end_date, 1)) runs[runs.length - 1] = { start_date: last.start_date, end_date: end_date > last.end_date ? end_date : last.end_date }
    else runs.push({ start_date, end_date })
  }
  return runs
}

/** A row's days: when the soldier is not present, and what is signed. A waiting move signs only the days it changes. */
export function rowPresence(leaves: readonly BoardLeave[], moves: ReadonlyMap<LeaveId, RoundMove>): RowPresence {
  const absences: LeaveDates[] = []
  const signs: DaySign[] = []
  const sign = (leave: BoardLeave, kind: SignKind, dates: LeaveDates) => {
    signs.push({ leave, kind, start_date: dates.start_date, end_date: dates.end_date })
  }
  for (const leave of leaves) {
    if (!takesAway(leave)) {
      sign(leave, 'duty', leave)
      continue
    }
    if (leave.status === 'approved') {
      absences.push(leave)
      const { asked = null } = leave
      const both = asked === null ? null : shared(asked, leave)
      // What stays on days of its own stands whole until it is answered; days that only narrow or stretch sign what changes.
      if (leave.layer === 'request') sign(leave, 'reason', both ?? leave)
      if (asked !== null) for (const dates of without(asked, both)) sign(leave, 'waiting', dates)
      if (both !== null) for (const dates of without(leave, both)) sign(leave, 'given_back', dates)
      continue
    }
    const move = moves.get(leave.id)
    const kept = move === undefined ? null : shared(move.from, leave)
    if (kept !== null) absences.push(kept)
    for (const dates of without(leave, kept)) sign(leave, 'waiting', dates)
    if (move !== undefined) for (const dates of without(move.from, kept)) sign(leave, 'given_back', dates)
  }
  return { absences: joined(absences), signs: signs.toSorted(byStart) }
}

/** The stretches of days a leave is pressed on: its own with those asked for instead, one where they meet. */
export function leaveRuns(leave: BoardLeave): LeaveDates[] {
  const own = { start_date: leave.start_date, end_date: leave.end_date }
  return joined(leave.asked === undefined || leave.asked === null ? [own] : [own, leave.asked])
}

/** Whether an approved leave takes the soldier away on a day. */
export function isAwayOn(presence: RowPresence, day: CalendarDate): boolean {
  return presence.absences.some((absence) => absence.start_date <= day && absence.end_date >= day)
}

/** When several leaves share a day: the one that waits, then the one with a reason, then the round's, then a duty. */
function rankOf(leave: BoardLeave): number {
  if (!takesAway(leave)) return 3
  if (leave.status === 'pending') return 0
  return leave.layer === 'request' ? 1 : 2
}

/** The leaves with the one a shared day belongs to first. */
export function byPrecedence(leaves: readonly BoardLeave[]): BoardLeave[] {
  return leaves.toSorted((a, b) => rankOf(a) - rankOf(b))
}

/** The leave a day of a row belongs to; NULL on a day the soldier is simply present. */
export function leaveOnDay(leaves: readonly BoardLeave[], day: CalendarDate): BoardLeave | null {
  const [first = null] = byPrecedence(leaves.filter((leave) => leave.start_date <= day && leave.end_date >= day))
  return first
}

/** What a press on a day of a row does. `mark`: the row is marked, and nothing opens. */
export type BoardPress =
  | { readonly kind: 'leave'; readonly leaveId: LeaveId }
  | { readonly kind: 'new'; readonly draft: NewLeaveDraft }
  | { readonly kind: 'mark' }
  | { readonly kind: 'none' }

/**
 * A day with a leave opens it for whoever may act on it, and for anyone else only marks the row, since the row already
 * shows it. A day the soldier is present, from today on, starts a new leave with the soldier and the day; one that has
 * passed, or of a soldier the actor may not ask for, starts nothing.
 */
export function boardPress({
  soldierId,
  day,
  today,
  leave,
  mayAct,
  mayAsk,
}: {
  readonly soldierId: SoldierId
  readonly day: CalendarDate
  readonly today: CalendarDate
  readonly leave: BoardLeave | null
  readonly mayAct: (leaveId: LeaveId) => boolean
  readonly mayAsk: boolean
}): BoardPress {
  if (leave !== null) return mayAct(leave.id) ? { kind: 'leave', leaveId: leave.id } : { kind: 'mark' }
  const draft = startsLeave(soldierId, day, today, mayAsk)
  return draft === null ? { kind: 'none' } : { kind: 'new', draft }
}

/** The leave a press on a day someone is present starts, that day alone; NULL on a past day, or for who may not ask. */
export function startsLeave(soldierId: SoldierId, day: CalendarDate, today: CalendarDate, mayAsk: boolean): NewLeaveDraft | null {
  return mayAsk && day >= today ? { soldier_id: soldierId, start_date: day, end_date: day } : null
}

/** Whether a new leave may take these days: from today on, and over no leave away and no request of the soldier. */
export function freeForLeave(dates: LeaveDates, leaves: readonly BoardLeave[], today: CalendarDate): boolean {
  return dates.start_date >= today && !leaves.some((leave) => takesAway(leave) && shared(leave, dates) !== null)
}
