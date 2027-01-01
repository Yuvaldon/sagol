// The width of a day on a phone's timeline (D-511, G2 and G3): whole days always fill the room between the names and
// the edge of the screen, from any first day, and a pinch lands on any whole number of them. Pure: pixels, day indexes.

/** The fewest and the most days in sight, whatever the room. */
export interface DayCounts {
  readonly fewest: number
  readonly most: number
}

/** The least width of a day that still shows a date of two digits: 13 px of digits, and air to the next one. */
const LEAST_DAY_PX = 17
/** How far past its ends a pinch may pull a day, as a share of the end's width, and how fast it gives. */
const GIVE = { share: 0.08, rate: 2 } as const
/** The names' column: the room around the longest name, 16 before it and 12 to the edge the days stop at; and its bounds. */
const NAMES = { aroundPx: 28, leastPx: 80, emptyPx: 120, screenShare: 0.33, leastNamePx: 92 } as const

const within = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value))

/** The most days that fit `free` pixels, each with its date, within `counts`. */
export function mostDays(free: number, counts: DayCounts): number {
  return within(Math.floor(free / LEAST_DAY_PX), counts.fewest, counts.most)
}

/** The count of days shown where `wanted` were asked for. */
export function countThatFits(wanted: number, free: number, counts: DayCounts): number {
  return within(Math.round(wanted), counts.fewest, mostDays(free, counts))
}

export function dayWidth(count: number, free: number): number {
  return free / count
}

/** The whole number of days nearest to a width a pinch left a day at. */
export function countAt(dayPx: number, free: number, counts: DayCounts): number {
  return countThatFits(dayPx <= 0 ? counts.most : free / dayPx, free, counts)
}

/** The first day in sight, kept where the last day in sight is one there is. */
function inside(index: number, total: number, count: number): number {
  return within(index, 0, Math.max(0, total - count))
}

/** The day a scroll rests on: the nearest one to where it stopped. */
export function restIndex(offset: number, dayPx: number, total: number, count: number): number {
  return dayPx <= 0 ? 0 : inside(Math.round(offset / dayPx), total, count)
}

/**
 * The first day in sight once a pinch settles at `dayPx`: `day`, with its fraction, was `place` pixels from the names,
 * and the whole first day that moves it least is taken.
 */
export function settledIndex(day: number, place: number, dayPx: number, total: number, count: number): number {
  return inside(Math.round(day - place / dayPx), total, count)
}

/**
 * The first day in sight once another number of days is asked for: the same one, unless `kept`, the day the reader is on, was
 * in sight and would drop out of it. Then it is the first.
 */
export function leadFor(lead: number, counts: { readonly from: number; readonly to: number }, kept: number | null, total: number): number {
  const drops = kept !== null && kept >= lead + counts.to && kept < lead + counts.from
  return inside(drops ? kept : lead, total, counts.to)
}

/** A day's width while two fingers are down: it follows them, and past the closest or the densest days gives less and less. */
export function pinchedWidth(startPx: number, ratio: number, free: number, counts: DayCounts): number {
  const raw = startPx * ratio
  const widest = free / counts.fewest
  const narrowest = free / mostDays(free, counts)
  const give = (past: number) => GIVE.share * (1 - Math.exp(-past * GIVE.rate))
  if (raw > widest) return widest * (1 + give(raw / widest - 1))
  if (raw < narrowest) return narrowest * (1 - give(narrowest / raw - 1))
  return raw
}

/** The widest a name may be on a screen before its family name is shortened: a third of it, and never so wide that `most` days have no room. */
export function longestName(screenPx: number, most: number): number {
  return Math.max(NAMES.leastNamePx, Math.min(screenPx * NAMES.screenShare, Math.floor(screenPx - most * LEAST_DAY_PX - NAMES.aroundPx)))
}

/** The names' column, as wide as the longest name on it needs. */
export function namesWidth(names: readonly number[], screenPx: number, most: number): number {
  if (names.length === 0) return NAMES.emptyPx
  return Math.max(NAMES.leastPx, Math.min(longestName(screenPx, most), Math.max(...names)) + NAMES.aroundPx)
}

const GERESH = '׳'

/** A name too long for the column: the first name whole, the family name by its first letter. */
export function shortName(first: string, last: string): string {
  const [initial] = [...last.trim()]
  return initial === undefined ? first : `${first} ${initial}${GERESH}`
}
