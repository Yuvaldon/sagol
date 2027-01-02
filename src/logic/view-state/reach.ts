import { BOARD, DATE_WINDOW, FIRST_DAY_OF_WEEK, WEEKEND_DAYS } from '@config'
import type { CalendarDate } from '@contracts'
import { addDays, addMonths, daysBetween, startOfMonth, startOfWeek, weekdayOf } from '@domain'
import { freeWindow, monthGridSpan, movementsSpan, type DateWindow } from './window'

// The days a phone's timeline holds (D-511, G2 and G3): it shows any whole number of days from any first day, scrolls
// freely, and reads more on either side before an end comes near. What it reads is decided here; where a scroll or a
// pinch rests is the drawing's. Pure.

/** The days read, both ends included. */
export interface Reach {
  readonly from: CalendarDate
  readonly to: CalendarDate
}

/** Whether a day is among those in sight; what is always there when it is, as the way back to today, rests on it (D-552). */
export function isInSight(sight: Reach, day: CalendarDate): boolean {
  return day >= sight.from && day <= sight.to
}

/** The days a timeline shows: `count` of them from the first. */
export function daysInSight(lead: CalendarDate, count: number): Reach {
  return { from: lead, to: addDays(lead, count - 1) }
}

/** The days a month is about. The days of its neighbours that fill its weeks are not its own. */
export function monthSight(month: CalendarDate): Reach {
  const from = startOfMonth(month)
  return { from, to: addDays(addMonths(from, 1), -1) }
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

/** A day of the month that most of the days in sight belong to. */
export function middleDay(lead: CalendarDate, count: number): CalendarDate {
  return addDays(lead, Math.floor(count / 2))
}

/** The day another view opens on: the marked one, else today, each while it is in sight; else the first day in sight. */
export function dayInSight(lead: CalendarDate, count: number, today: CalendarDate, marked: CalendarDate | undefined): CalendarDate {
  const sight = daysInSight(lead, count)
  return [marked, today].find((day) => day !== undefined && isInSight(sight, day)) ?? lead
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

/**
 * The days a phone's calendar reads for a month (D-518): its whole weeks and a day on either side, so a leave that goes on
 * from the day before the first is known to, and nobody seems to leave on it.
 */
export function monthReach(month: CalendarDate): Reach {
  const { from, to } = monthGridSpan(month)
  return { from: addDays(from, -1), to: addDays(to, 1) }
}

/** The month's whole weeks. */
export function monthWeeks(month: CalendarDate): readonly (readonly CalendarDate[])[] {
  const { from, to } = monthGridSpan(month)
  return Array.from({ length: (daysBetween(from, to) + 1) / DATE_WINDOW.days }, (_, week) =>
    Array.from({ length: DATE_WINDOW.days }, (_day, index) => addDays(from, week * DATE_WINDOW.days + index)),
  )
}

/** The day that rises when none was chosen: today in its own month, the first of any other. */
export function dayOfMonth(month: CalendarDate, today: CalendarDate): CalendarDate {
  return startOfMonth(month) === startOfMonth(today) ? today : startOfMonth(month)
}

/** Whether the calendar opens on the board's day, risen: another view was left on it, so it was asked for. */
export function opensRisen(day: CalendarDate, today: CalendarDate): boolean {
  return day !== dayOfMonth(day, today)
}

/** How much of the screen the calendar's day takes: none, half under the month, or all of it under its week. */
export type DayStop = 0 | 1 | 2

/**
 * What a press on a day of the calendar does (D-538). In the whole month it chooses the day and no more, so it can be asked for
 * from there; a press on the chosen day raises it, and over half a screen takes it back down.
 */
export function dayPressed(day: CalendarDate, chosen: CalendarDate | null, stop: DayStop): { readonly chooses: boolean; readonly stop: DayStop } {
  if (day !== chosen) return { chooses: true, stop }
  return { chooses: false, stop: stop === 0 ? 1 : stop === 1 ? 0 : stop }
}

/**
 * What a press on a date of the timeline does (D-564): it marks the day; a press on the marked day opens what is on it, and one
 * more lets go of both.
 */
export function datePressed(day: CalendarDate, marked: CalendarDate | undefined, open: boolean): { readonly toggles: boolean; readonly open: boolean } {
  if (day !== marked) return { toggles: true, open }
  return open ? { toggles: true, open: false } : { toggles: false, open: true }
}

/** A small month of the year view: its days, and how many places stand empty before the first. */
export interface YearMonth {
  readonly first: CalendarDate
  readonly lead: number
  readonly days: readonly CalendarDate[]
}

/** The year of a month with the one before it and the one after (D-518), each by its months. */
export function yearMonths(month: CalendarDate): readonly { readonly year: string; readonly months: readonly YearMonth[] }[] {
  const january = `${month.slice(0, 4)}-01-01`
  return [-1, 0, 1].map((offset) => {
    const start = addMonths(january, offset * 12)
    return {
      year: start.slice(0, 4),
      months: Array.from({ length: 12 }, (_, index) => {
        const first = addMonths(start, index)
        const count = daysBetween(first, addMonths(first, 1))
        return { first, lead: daysBetween(startOfWeek(first, FIRST_DAY_OF_WEEK), first), days: Array.from({ length: count }, (_day, place) => addDays(first, place)) }
      }),
    }
  })
}

/** The days a phone's movements read around the day they open on (D-519). */
export function movementsReach(day: CalendarDate): Reach {
  return movementsSpan(day, BOARD.movements.before, BOARD.movements.after)
}

/** More days at one end, as a scroll comes near it; the same reach once it holds all that a window may. */
export function widerReach(reach: Reach, end: 'before' | 'after'): Reach {
  const room = DATE_WINDOW.maxDays - (daysBetween(reach.from, reach.to) + 1)
  const more = Math.min(BOARD.movements.step, room)
  if (more <= 0) return reach
  return end === 'before' ? { ...reach, from: addDays(reach.from, -more) } : { ...reach, to: addDays(reach.to, more) }
}

/** The day a step sideways leads to (D-590). */
export function dayBeside(day: CalendarDate, step: -1 | 1): CalendarDate {
  return addDays(day, step)
}

/** The month in sight once a step led to `day`: the same, until the day is out of it. */
export function monthHolding(month: CalendarDate, day: CalendarDate): CalendarDate {
  return startOfMonth(month) === startOfMonth(day) ? month : day
}

/**
 * The step from a chosen day that turns what stands above it (D-591): over half a screen the month, once the day beside is out of it; over
 * the whole day its own week. NULL when both days beside stand in what is in sight already.
 */
export function turnBeside(month: CalendarDate, day: CalendarDate, stop: DayStop): -1 | 1 | null {
  const turns = (step: -1 | 1) => {
    const to = dayBeside(day, step)
    return stop === 2 ? openingDay(to) !== openingDay(day) : monthHolding(month, to) !== month
  }
  return turns(1) ? 1 : turns(-1) ? -1 : null
}

/** The first day in sight once a step led to `day`: the same while it is in sight, else as near as brings it there. */
export function leadHolding(lead: CalendarDate, count: number, day: CalendarDate): CalendarDate {
  const sight = daysInSight(lead, count)
  if (isInSight(sight, day)) return lead
  return day < lead ? day : addDays(day, 1 - count)
}
