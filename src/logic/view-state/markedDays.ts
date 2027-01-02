import type { CalendarDate } from '@contracts'
import { compareDates } from '@domain'

// A range marked on a phone's calendar (D-560): a day that is held begins it, and the next day pressed ends it. It writes
// nothing; it only fills the request that is asked next. Pure.

export interface MarkedDays {
  readonly from: CalendarDate
  /** NULL until its other end is pressed. */
  readonly to: CalendarDate | null
}

export function heldRange(day: CalendarDate): MarkedDays {
  return { from: day, to: null }
}

/** The range closed by a press; the earlier of its two days is its first. */
export function pressedRange(range: MarkedDays, day: CalendarDate): MarkedDays {
  return compareDates(day, range.from) < 0 ? { from: day, to: range.from } : { from: range.from, to: day }
}

export function coversDay(range: MarkedDays | null, day: CalendarDate): boolean {
  return range !== null && compareDates(range.from, day) <= 0 && compareDates(day, range.to ?? range.from) <= 0
}

/** The days a request is written for: what was chosen, from today on; today, when nothing was or all of it has passed. */
export function askedDays(first: CalendarDate | null, last: CalendarDate | null, today: CalendarDate): { readonly start_date: CalendarDate; readonly end_date: CalendarDate } {
  const end = last ?? first
  if (first === null || end === null || compareDates(end, today) < 0) return { start_date: today, end_date: today }
  return { start_date: compareDates(first, today) < 0 ? today : first, end_date: end }
}
