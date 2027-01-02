import { BOARD } from '@config'

// Where everything on a phone's calendar stands (D-518). One number places it all: 0 is the month, 1 the month above
// half a screen of the day, 2 the whole day under its own week. A finger moves that number and nothing else, so no two
// parts can disagree, and a movement can stop or turn back anywhere. Pure: pixels, and pixels per millisecond.

const { gapPx, name, names, morePx, events } = BOARD.calendar

/** What the parts measure: the board's calendar, or the one of the pilot's two screens (D-536). */
const measuresOf = ({ writes }: CalendarFrame) => (writes === undefined ? BOARD.calendar : events)

/** What it is measured in: the room under the weekday letters, what the floating bar keeps of it, and the weeks. */
export interface CalendarFrame {
  readonly height: number
  readonly reserve: number
  readonly weeks: number
  /** What a cell writes, in the calendar of the pilot's two screens (D-536): names of a line each, or words in two. */
  readonly writes?: Writes
}

/** Where on the way to half a screen a request begins to turn into its line. */
const THIN_FROM = 0.7

export type Writes = 'names' | 'words'

export type Stop = 0 | 1 | 2

/** A week of the month at rest: the weeks share the room above the bar. */
export function monthWeekPx(frame: CalendarFrame): number {
  return Math.max(measuresOf(frame).weekPx, (frame.height - frame.reserve) / frame.weeks)
}

/** The day's top at each stop. */
function tops(frame: CalendarFrame): readonly [number, number, number] {
  const { height, weeks } = frame
  const { weekPx } = measuresOf(frame)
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
  /** How far a request has gone from words on a ground to one thin line, 0 to 1: only once it is nearly as thin as one. */
  readonly thin: number
  /** How much of a cell's words is left. */
  readonly words: number
  /** How much of its lines is left: none once the whole screen is the day's (D-536). */
  readonly lines: number
}

export function placed(at: number, frame: CalendarFrame, chosenWeek: number): Placed {
  const { weekPx, airPx, line, name: named } = measuresOf(frame)
  const written = frame.writes === 'words' ? events.words : named
  const risen = Math.min(1, at)
  const past = Math.max(0, at - 1)
  const mix = (from: number, to: number) => from + (to - from) * risen
  const week = mix(monthWeekPx(frame), weekPx)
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
    thin: Math.max(0, (risen - THIN_FROM) / (1 - THIN_FROM)),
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

/**
 * A month that stands beside its day (D-565): at rest, and where its weeks are too low for a name and the count of the rest, each
 * request is the thin line it is over half a screen.
 */
export function placedBeside(frame: CalendarFrame): Placed {
  const rest = placed(0, frame, 0)
  const { topPx, heightPx } = events.name
  const close = { pillTopPx: events.beside.topPx, pillStepPx: events.beside.stepPx }
  return rest.weekPx >= topPx + heightPx + morePx ? { ...rest, ...(frame.writes === 'words' ? {} : close) } : { ...placed(1, frame, 0), weekPx: rest.weekPx, monthPx: rest.monthPx }
}

/**
 * The day while the month above it turns to one of another height (D-591): its top goes from the one to the other as the month comes in, so
 * its name never jumps. Its height is the taller of the two all the way, and changes once.
 */
export function turned(here: Placed, there: Placed, share: number): Placed {
  return { ...here, dayTopPx: here.dayTopPx + (there.dayTopPx - here.dayTopPx) * share, dayPx: Math.max(here.dayPx, there.dayPx) }
}

/** How a month stands: at a stop of its day, or beside it for good. */
export type MonthStand = Stop | 'beside'

export const standing = (stand: MonthStand, frame: CalendarFrame, chosenWeek: number): Placed => (stand === 'beside' ? placedBeside(frame) : placed(stand, frame, chosenWeek))

/** What the page writes of a place, each as a custom property its parts are drawn by. */
export function placeVars(at: Placed): Readonly<Record<`--${string}`, string>> {
  const px = (value: number) => `${value.toFixed(2)}px`
  return {
    '--week': px(at.weekPx),
    '--month': px(at.monthPx),
    '--rise': px(at.risePx),
    '--day-top': px(at.dayTopPx),
    '--day-height': px(at.dayPx),
    '--air': px(at.airPx),
    '--pill-top': px(at.pillTopPx),
    '--pill-step': px(at.pillStepPx),
    '--pill': px(at.pillPx),
    '--words': at.words.toFixed(3),
    '--thin': at.thin.toFixed(3),
    '--lines': at.lines.toFixed(3),
  }
}

/** How many leaves a cell names, when some day of the week has `most`: never one cut in half, with room for the count. */
export function linesOf(weekHeight: number, most: number, measures: { readonly name: { readonly topPx: number; readonly stepPx: number }; readonly names: number } = { name, names }): number {
  const { topPx, stepPx } = measures.name
  const room = weekHeight - topPx
  const fit = Math.max(1, Math.min(measures.names, Math.floor(room / stepPx)))
  return most > fit && fit > 1 && room < fit * stepPx + morePx ? fit - 1 : fit
}

/** The same in the calendar of the pilot's two screens (D-536): as many as a tall cell holds. */
export function eventLinesOf(weekHeight: number, most: number): number {
  return linesOf(weekHeight, most, { name: events.name, names: events.most })
}

/** Whether every leave of the month has two lines of a cell to be written in, when some week of it has `most` (D-536). */
export function inWords(weekHeight: number, most: number): boolean {
  return weekHeight - events.words.topPx >= Math.max(1, most) * events.words.stepPx
}
