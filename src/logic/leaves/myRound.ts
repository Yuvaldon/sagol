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
  const oneThing = (a: (typeof told)[number], b: (typeof told)[number] | undefined) => b !== undefined && a.kind === b.kind && a.leave_id === b.leave_id
  const days = told.map((day, index): RoundDay => ({ ...day, starts: !oneThing(day, told[index - 1]), ends: !oneThing(day, told[index + 1]) }))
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
