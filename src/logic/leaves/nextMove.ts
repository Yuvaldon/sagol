import { TODAY } from '@config'
import type { CalendarDate } from '@contracts'
import { compareDates, daysBetween } from '@domain'
import type { MyDay } from './workflow'

// The one sentence under the greeting of "היום" (D-522): when the soldier leaves or returns next, and how that day is said.
// Which day, and which of the forms, are decided here; the screen only has the words. Pure.

/** A day as a person says it: today, tomorrow, in so many days, and from a week on by its date. */
export type When =
  | { readonly kind: 'today' }
  | { readonly kind: 'tomorrow' }
  | { readonly kind: 'in'; readonly days: number; readonly day: CalendarDate }
  | { readonly kind: 'on'; readonly day: CalendarDate }

const WEEK = 7

export function whenOf(today: CalendarDate, day: CalendarDate): When {
  const days = daysBetween(today, day)
  if (days === 0) return { kind: 'today' }
  if (days === 1) return { kind: 'tomorrow' }
  return days < WEEK ? { kind: 'in', days, day } : { kind: 'on', day }
}

export interface Move {
  readonly move: 'out' | 'back'
  readonly when: When
}

export interface NextMove extends Move {
  /** On the day of a move, the one after it: whoever leaves today is told when they return. */
  readonly then: Move | null
}

const isAway = (day: MyDay | undefined) => day?.state === 'away' || day?.state === 'round'

/**
 * The next move of a soldier by their days, which start before today so that a leave that begins today is told from one
 * that goes on. An absence leaves on its first day and returns on its last, as on the boards (D-517). NULL when the days
 * hold none, or not its end: nothing is said that is not known.
 */
export function nextMove(days: readonly MyDay[], today: CalendarDate): NextMove | null {
  const at = days.findIndex((day) => compareDates(day.date, today) === 0)
  if (at < 0) return null
  const move = (kind: Move['move'], index: number): Move | null => {
    const day = days[index]
    return index < 0 || day === undefined ? null : { move: kind, when: whenOf(today, day.date) }
  }
  const outFrom = (from: number) => move('out', days.findIndex((day, index) => index >= from && isAway(day)))
  if (!isAway(days[at])) {
    const out = outFrom(at)
    return out === null ? null : { ...out, then: null }
  }
  const present = days.findIndex((day, index) => index > at && !isAway(day))
  const back = present < 0 ? null : move('back', present - 1)
  const leaves = at > 0 && !isAway(days[at - 1])
  if (leaves) return { move: 'out', when: { kind: 'today' }, then: back }
  if (back === null) return null
  return { ...back, then: back.when.kind === 'today' ? outFrom(present) : null }
}

export type DayPart = 'morning' | 'noon' | 'evening' | 'night'

/** The part of the day an hour is in, for the greeting. */
export function dayPartOf(hour: number): DayPart {
  const { morning, noon, evening, night } = TODAY.partsFrom
  if (hour >= night || hour < morning) return 'night'
  if (hour >= evening) return 'evening'
  return hour >= noon ? 'noon' : 'morning'
}
