import type { CalendarDate } from '@contracts'
import { isWeekend } from '@logic'

// The ink of a day's letter and number, the same in the month and above the timeline (D-554). A Friday and a Saturday are told
// apart by their color alone: no ground, no line.

const TODAY = 'bg-action-solid font-bold text-on-action'

export function letterInk(day: CalendarDate): string {
  return isWeekend(day) ? 'text-weekend' : 'text-text-muted'
}

/** A day that has passed is lighter and fainter than one to come. */
export function numberInk(day: CalendarDate, today: CalendarDate): string {
  if (day === today) return TODAY
  if (day < today) return `font-medium ${isWeekend(day) ? 'text-weekend-past' : 'text-text-muted'}`
  return `font-semibold ${isWeekend(day) ? 'text-weekend' : 'text-text'}`
}
