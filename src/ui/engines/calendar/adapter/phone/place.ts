import { BOARD } from '@config'

// Where everything on a phone's calendar stands (D-518). One number places it all: 0 is the month, 1 the month above
// half a screen of the day, 2 the whole day under its own week. A finger moves that number and nothing else, so no two
// parts can disagree, and a movement can stop or turn back anywhere. Pure: pixels, and pixels per millisecond.

const { weekPx, gapPx, name, words, line, names, morePx, airPx } = BOARD.calendar

/** What it is measured in: the room under the weekday letters, what the floating bar keeps of it, and the weeks. */
export interface CalendarFrame {
  readonly height: number
  readonly reserve: number
  readonly weeks: number
  /** Whether what is written in a cell takes two lines of it (D-536). */
  readonly inWords?: boolean
}

export type Stop = 0 | 1 | 2

/** A week of the month at rest: the weeks share the room above the bar. */
export function monthWeekPx(frame: CalendarFrame): number {
  return Math.max(weekPx, (frame.height - frame.reserve) / frame.weeks)
}

/** The day's top at each stop. */
function tops({ height, weeks }: CalendarFrame): readonly [number, number, number] {
  return [height, weeks * weekPx + gapPx, weekPx + gapPx]
}

export function dayTop(at: number, frame: CalendarFrame): number {
  const [month, half, whole] = tops(frame)
  return at <= 1 ? month + (half - month) * at : half + (whole - half) * (at - 1)
}

/** The number whose day stands at `top`: what a finger that drags it asks for. */
export function placeOf(top: number, frame: CalendarFrame): number {
  const [month, half, whole] = tops(frame)
  if (top >= half) return month === half ? 1 : Math.max(0, (month - top) / (month - half))
  return half === whole ? 2 : Math.min(2, 1 + (half - top) / (half - whole))
}

export interface Placed {
  readonly weekPx: number
  readonly monthPx: number
  /** How far the weeks rise under the weekday letters, until only the chosen one is left. */
  readonly risePx: number
  readonly dayTopPx: number
  readonly dayPx: number
  readonly airPx: number
  readonly pillTopPx: number
  readonly pillStepPx: number
  readonly pillPx: number
  /** How much of a cell's words is left. */
  readonly words: number
  /** How much of its lines is left: none once the whole screen is the day's (D-536). */
  readonly lines: number
}

export function placed(at: number, frame: CalendarFrame, chosenWeek: number): Placed {
  const risen = Math.min(1, at)
  const past = Math.max(0, at - 1)
  const mix = (from: number, to: number) => from + (to - from) * risen
  const week = mix(monthWeekPx(frame), weekPx)
  const written = frame.inWords === true ? words : name
  return {
    weekPx: week,
    monthPx: at <= 1 ? frame.weeks * week : weekPx * (frame.weeks - (frame.weeks - 1) * past),
    risePx: weekPx * Math.max(0, chosenWeek) * past,
    dayTopPx: dayTop(at, frame),
    dayPx: frame.height - dayTop(Math.max(1, at), frame),
    airPx: mix(airPx.month, airPx.day),
    pillTopPx: mix(written.topPx, line.topPx),
    pillStepPx: mix(written.stepPx, line.stepPx),
    pillPx: mix(written.heightPx, line.heightPx),
    words: Math.max(0, 1 - 2.4 * risen),
    lines: Math.max(0, 1 - 1.8 * past),
  }
}

/**
 * Where a released finger leaves it: the nearest stop, or, thrown, one stop on from where it started, past where it is.
 * `velocity` is the finger's, positive downward.
 */
export function landing(at: number, from: Stop, velocity: number): Stop {
  const stop = (value: number): Stop => (value <= 0 ? 0 : value >= 2 ? 2 : 1)
  if (Math.abs(velocity) <= BOARD.calendar.flickPxPerMs) return stop(Math.round(at))
  return velocity < 0 ? stop(Math.max(from + 1, Math.ceil(at))) : stop(Math.min(from - 1, Math.floor(at)))
}

/** How many leaves a cell names, when some day of the week has `most`: never one cut in half, with room for the count. */
export function linesOf(weekHeight: number, most: number, atMost: number = names): number {
  const room = weekHeight - name.topPx
  const fit = Math.max(1, Math.min(atMost, Math.floor(room / name.stepPx)))
  return most > fit && fit > 1 && room < fit * name.stepPx + morePx ? fit - 1 : fit
}

/** Whether every leave of the month has two lines of a cell to be written in, when some week of it has `most` (D-536). */
export function inWords(weekHeight: number, most: number): boolean {
  return weekHeight - words.topPx >= Math.max(1, most) * words.stepPx
}
