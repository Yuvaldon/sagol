// Where a row's bar and its pills stand (D-511, G1), in days from the first day held, with their fractions: the bar ends
// in the middle of the day a soldier leaves and starts in the middle of the day they return, and the pill of a leave
// with a sign sits inside that opening. Pure: day indexes, no domain.

/** Some whole days, both ends included; they may reach past the days held. */
export interface DaySpan {
  readonly start: number
  readonly end: number
}

/** A drawn stretch, in days; `goesBefore` and `goesAfter` say it goes on past an edge of the days held, and is flat there. */
export interface Stretch {
  readonly from: number
  readonly to: number
  readonly goesBefore: boolean
  readonly goesAfter: boolean
}

/** Where in its day an edge stands. An absence of one day opens almost the whole of it. */
const BAR = { edge: 0.5, oneDay: 0.04 } as const
const PILL = { edge: 0.58, oneDay: 0.06, touching: 0.1 } as const

/** Spans by their first day, those that touch as one. */
export function joined(spans: readonly DaySpan[]): DaySpan[] {
  const whole: DaySpan[] = []
  for (const span of spans.toSorted((one, other) => one.start - other.start)) {
    const before = whole.at(-1)
    if (before !== undefined && span.start <= before.end + 1) whole[whole.length - 1] = { start: before.start, end: Math.max(before.end, span.end) }
    else whole.push(span)
  }
  return whole
}

/** The stretches a soldier is present, over `inScope`, a flag for each day held; the absences by first day, none touching. */
export function bars(absences: readonly DaySpan[], inScope: readonly boolean[]): Stretch[] {
  const total = inScope.length
  const drawn: { from: number; to: number }[] = []
  let from = 0
  for (const { start, end } of absences) {
    if (end < 0 || start >= total) continue
    const inset = start === end ? BAR.oneDay : BAR.edge
    const leaves = start < 0 ? 0 : start + inset
    if (leaves > from) drawn.push({ from, to: leaves })
    from = end >= total ? total : end + 1 - inset
  }
  if (from < total) drawn.push({ from, to: total })
  return drawn
    .flatMap((bar) => cut(bar, inScope))
    .map((bar) => ({ ...bar, goesBefore: bar.from === 0, goesAfter: bar.to === total }))
}

/** A stretch, without the days out of scope. */
function cut(bar: { readonly from: number; readonly to: number }, inScope: readonly boolean[]): { from: number; to: number }[] {
  const parts: { from: number; to: number }[] = []
  let open: number | null = null
  for (let day = Math.floor(bar.from); day < bar.to; day += 1) {
    if (inScope[day] === true) open ??= Math.max(bar.from, day)
    else if (open !== null) {
      parts.push({ from: open, to: day })
      open = null
    }
  }
  if (open !== null) parts.push({ from: open, to: bar.to })
  return parts
}

/** The pill of some days with a sign, among the row's absences: near the edge of its day where another absence touches it. */
export function signEdges({ start, end }: DaySpan, absences: readonly DaySpan[], total: number): Stretch {
  const away = (day: number) => absences.some((absence) => absence.start <= day && absence.end >= day)
  const one = start === end
  const before = one ? PILL.oneDay : away(start - 1) ? PILL.touching : PILL.edge
  const after = one ? PILL.oneDay : away(end + 1) ? PILL.touching : PILL.edge
  const goesBefore = start < 0
  const goesAfter = end >= total
  return { from: goesBefore ? 0 : start + before, to: goesAfter ? total : end + 1 - after, goesBefore, goesAfter }
}

/**
 * The line each span stands on: 0 is the row itself. In order, each takes the first line free on all its days; one that
 * may not stand on the row (`offRow`) starts from the line below it.
 */
export function lanesOf(spans: readonly DaySpan[], offRow: (index: number) => boolean = () => false): number[] {
  const taken: DaySpan[][] = []
  const lanes = spans.map(() => 0)
  const order = spans.map((_, index) => index).sort((a, b) => Number(offRow(a)) - Number(offRow(b)))
  for (const index of order) {
    const span = spans[index]
    if (span === undefined) continue
    let lane = offRow(index) ? 1 : 0
    while (taken[lane]?.some((other) => other.start <= span.end && other.end >= span.start) === true) lane += 1
    taken[lane] = [...(taken[lane] ?? []), span]
    lanes[index] = lane
  }
  return lanes
}

/** How many lines the days in sight ask of a row (D-562): those of the signs on them, and one where none has a line of its own. */
export function linesInSight(placed: readonly { readonly span: DaySpan; readonly lane: number }[], sight: DaySpan): number {
  return Math.max(0, ...placed.filter(({ span }) => span.start <= sight.end && span.end >= sight.start).map(({ lane }) => lane)) + 1
}
