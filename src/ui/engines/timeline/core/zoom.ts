// The timeline under two fingers (D-501): the day's width follows how far apart the fingers are, the day between them
// stays where it is, and the release steps the range when the fingers ended far enough apart or together. Pure: pixels,
// a ratio of spans, and day indexes.

/** The narrowest and widest day a range of the pinch shows: a month's or a rotation's, and the week's. */
export interface DayLimits {
  readonly min: number
  readonly max: number
}

/**
 * The day's width while two fingers are down: the width they started on, times how far apart they are now against
 * where they started. Past the widest or the narrowest range it gives less and less (`give`, D-500's rubber band).
 */
export function pinchedDay(startDay: number, ratio: number, limits: DayLimits, give: (overshoot: number) => number): number {
  const raw = startDay * ratio
  if (raw > limits.max) return limits.max + give(raw - limits.max)
  if (raw < limits.min) return Math.max(1, limits.min - give(limits.min - raw))
  return raw
}

/** Which way a released pinch steps the range: apart (fewer days) or together (more), or not at all. */
export function pinchStep(ratio: number, stepRatio: number): 'spread' | 'squeeze' | null {
  if (ratio >= stepRatio) return 'spread'
  if (ratio <= 1 / stepRatio) return 'squeeze'
  return null
}

/** The scroller's box on screen and its direction. */
export interface ScrollBox {
  readonly left: number
  readonly right: number
  readonly rtl: boolean
}

/**
 * How far from the content's inline start a point on screen at `x` lies. In a right-to-left scroller the start is the
 * right edge and `scrollLeft` runs from 0 down (Chrome, Firefox and Safari alike).
 */
export function offsetAt(x: number, box: ScrollBox, scrollLeft: number): number {
  return box.rtl ? box.right - scrollLeft - x : x - box.left + scrollLeft
}

/** The `scrollLeft` that puts the content's inline offset `offset` at `x` on screen. */
export function scrollFor(offset: number, x: number, box: ScrollBox): number {
  return box.rtl ? box.right - offset - x : offset - x + box.left
}

/** The day, with its fraction, at an inline offset of the rows: after the name column, `dayPx` a day. */
export function dayAt(offset: number, nameColumnPx: number, dayPx: number): number {
  return dayPx <= 0 ? 0 : (offset - nameColumnPx) / dayPx
}

/** The inline offset of a day, with its fraction. */
export function offsetOfDay(day: number, nameColumnPx: number, dayPx: number): number {
  return nameColumnPx + day * dayPx
}
