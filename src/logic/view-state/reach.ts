import { BOARD, DATE_WINDOW, FIRST_DAY_OF_WEEK, WEEKEND_DAYS } from '@config'
import type { CalendarDate } from '@contracts'
import { addDays, daysBetween, startOfWeek, weekdayOf } from '@domain'
import { freeWindow, type DateWindow } from './window'

// The days a phone's timeline holds (D-511, G2 and G3): it shows any whole number of days from any first day, scrolls
// freely, and reads more on either side before an end comes near. What it reads is decided here; where a scroll or a
// pinch rests is the drawing's. Pure.

/** The days read, both ends included. */
export interface Reach {
  readonly from: CalendarDate
  readonly to: CalendarDate
}

/** The first day in sight when the timeline opens on a day: the first of its week. */
export function openingDay(day: CalendarDate): CalendarDate {
  return startOfWeek(day, FIRST_DAY_OF_WEEK)
}

/**
 * The days to hold while `count` days from `lead` are in sight: those held already, unless an end of them is near; then
 * whole weeks on both sides of the days in sight.
 */
export function reachFor(held: Reach | null, lead: CalendarDate, count: number): Reach {
  const { weeksBefore, weeksAfter, nearDays } = BOARD.reach
  const last = addDays(lead, count - 1)
  if (held !== null && daysBetween(held.from, lead) > nearDays && daysBetween(last, held.to) > nearDays) return held
  const week = openingDay(lead)
  return {
    from: addDays(week, -weeksBefore * DATE_WINDOW.days),
    to: addDays(week, weeksAfter * DATE_WINDOW.days - 1),
  }
}

/** The first day in sight, kept where all `count` days in sight are held. */
export function insideReach(reach: Reach, lead: CalendarDate, count: number): CalendarDate {
  const last = addDays(reach.to, 1 - count)
  if (lead > last) return last > reach.from ? last : reach.from
  return lead < reach.from ? reach.from : lead
}

/** A day of the month that most of the days in sight belong to. */
export function middleDay(lead: CalendarDate, count: number): CalendarDate {
  return addDays(lead, Math.floor(count / 2))
}

/** The day another view opens on: the marked one, else today, each while it is in sight; else the first day in sight. */
export function dayInSight(lead: CalendarDate, count: number, today: CalendarDate, marked: CalendarDate | undefined): CalendarDate {
  const last = addDays(lead, count - 1)
  return [marked, today].find((day) => day !== undefined && day >= lead && day <= last) ?? lead
}

export function startsWeek(day: CalendarDate): boolean {
  return weekdayOf(day) === FIRST_DAY_OF_WEEK
}

export function isWeekend(day: CalendarDate): boolean {
  return WEEKEND_DAYS.includes(weekdayOf(day))
}

export function reachWindow(reach: Reach, today: CalendarDate): DateWindow {
  return freeWindow(reach, today)
}
