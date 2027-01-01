import { FIRST_DAY_OF_WEEK, MINE } from '@config'
import type { CalendarDate, Leave, LeaveId, LeaveType, SoldierId } from '@contracts'
import { addDays, addMonths, compareDates, daysBetween, endOfMonth, spanCovers, startOfMonth, startOfWeek, type DateSpan } from '@domain'
import { selectionCovers, weeksOf, type DaySelection } from './calendar'
import { myDays, type MyDay } from './workflow'

// "הסבב שלי" of a soldier as a calendar (D-533): each day of their round as the board tells it, present, at home, or a
// request; which days they may mark for a new one, and what a press on a day does to the marking. Pure.

/** Outside the round there is nothing to tell. */
export type RoundDayKind = 'present' | 'home' | 'away' | 'waiting' | 'outside'

export interface RoundDay {
  readonly date: CalendarDate
  readonly kind: RoundDayKind
  /** The leave that makes the day what it is; NULL for a day of presence. */
  readonly leave_id: LeaveId | null
  /** The first, and the last, of days in a row that are one thing: one run of presence, or one request. */
  readonly starts: boolean
  readonly ends: boolean
}

export type RoundWeek = readonly (RoundDay | null)[]

export interface MyRound {
  /** Whole weeks from the one of today; of a round that has not begun, or is over, its nearest. */
  readonly near: readonly RoundWeek[]
  /** Every month of the round, whole. */
  readonly months: readonly { readonly first: CalendarDate; readonly weeks: readonly RoundWeek[] }[]
}

const KINDS: Readonly<Record<MyDay['state'], RoundDayKind>> = { base: 'present', round: 'home', away: 'away', pending: 'waiting' }

const DAYS_IN_WEEK = 7

const later = (a: CalendarDate, b: CalendarDate) => (compareDates(a, b) < 0 ? b : a)
const earlier = (a: CalendarDate, b: CalendarDate) => (compareDates(a, b) < 0 ? a : b)

export interface MyRoundInput {
  readonly soldierId: SoldierId
  readonly leaves: readonly Leave[]
  readonly types: readonly LeaveType[]
  /** The days they serve in the rotation, in order; the last may have no end. */
  readonly served: readonly DateSpan[]
  readonly today: CalendarDate
}

type Told = Pick<RoundDay, 'date' | 'kind' | 'leave_id'>

/** Days in a row, each with whether a run of one thing starts or ends on it. */
function inRuns(days: readonly Told[]): RoundDay[] {
  const oneThing = (a: Told, b: Told | undefined) => b !== undefined && a.kind === b.kind && a.leave_id === b.leave_id
  return days.map((day, index) => ({ ...day, starts: !oneThing(day, days[index - 1]), ends: !oneThing(day, days[index + 1]) }))
}

/**
 * The days of the round as a calendar that writes the requests themselves (D-538): where the soldier is, and no more. One that
 * waits takes nobody away, so its days are days of presence, in one run with those around them.
 */
export function calendarDays(round: MyRound): ReadonlyMap<CalendarDate, RoundDay> {
  const days = round.months.flatMap(({ weeks }) => weeks.flatMap((week) => week.flatMap((day) => (day === null ? [] : [day]))))
  const placed = inRuns(days.map(({ date, kind, leave_id }) => (kind === 'waiting' ? { date, kind: 'present', leave_id: null } : { date, kind, leave_id })))
  return new Map(placed.flatMap((day) => (day.kind === 'outside' ? [] : [[day.date, day] as const])))
}

export function myRound({ soldierId, leaves, types, served, today }: MyRoundInput): MyRound {
  const first = served[0]?.valid_from ?? today
  // A round with no end yet shows some months ahead.
  const last = served.at(-1)?.valid_to ?? later(first, addMonths(today, MINE.openRoundMonths))
  const near = startOfWeek(later(first, earlier(today, last)), FIRST_DAY_OF_WEEK)
  const nearDays = MINE.nearWeeks * DAYS_IN_WEEK
  const from = earlier(near, startOfMonth(first))
  const to = later(addDays(near, nearDays), endOfMonth(last))
  const inside = (day: CalendarDate) => served.some((span) => spanCovers(span, day))
  const told = myDays(soldierId, leaves, types, from, daysBetween(from, to) + 1).map(({ date, state, leave_id }) =>
    inside(date) ? { date, kind: KINDS[state], leave_id } : { date, kind: 'outside' as const, leave_id: null },
  )
  const days = inRuns(told)
  const cut = (start: CalendarDate, count: number) => weeksOf(days.slice(daysBetween(from, start), daysBetween(from, start) + count))
  const months: MyRound['months'][number][] = []
  for (let month = startOfMonth(first); compareDates(month, last) <= 0; month = addMonths(month, 1)) {
    months.push({ first: month, weeks: cut(month, daysBetween(month, endOfMonth(month)) + 1) })
  }
  return { near: cut(near, nearDays), months }
}

/** A soldier asks to be away on days they are present, from today on; every other day opens what it is. */
export function mayMark(day: RoundDay, today: CalendarDate): boolean {
  return day.kind === 'present' && compareDates(day.date, today) >= 0
}

/**
 * The marking after a press on a day: the first press takes a day, the second makes a range of it, a press on a marked day
 * clears, and one beside a range starts over.
 */
export function markDay(marked: DaySelection | null, day: CalendarDate): DaySelection | null {
  if (marked === null) return { start: day, end: day }
  if (selectionCovers(marked, day)) return null
  if (marked.start !== marked.end) return { start: day, end: day }
  return compareDates(day, marked.start) < 0 ? { start: day, end: marked.start } : { start: marked.start, end: day }
}
