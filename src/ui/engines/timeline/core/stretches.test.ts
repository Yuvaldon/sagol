import { describe, expect, it } from 'vitest'
import { bars, joined, lanesOf, linesInSight, signEdges, type DaySpan } from './stretches'

const at = (start: number, end: number): DaySpan => ({ start, end })
const round2 = (n: number) => Math.round(n * 100) / 100

describe('days away that touch (D-592)', () => {
  it('are one, whatever order they come in, and others stay apart', () => {
    expect(joined([at(5, 6), at(1, 2), at(3, 3)])).toEqual([at(1, 3), at(5, 6)])
    expect(joined([at(1, 6), at(2, 3)])).toEqual([at(1, 6)])
  })
})

describe('the bar that says a soldier is present (D-511, G1)', () => {
  const all = (count: number) => Array.from({ length: count }, () => true)
  const shown = (absences: DaySpan[], count = 14, inScope = all(count)) => bars(absences, inScope).map((bar) => [round2(bar.from), round2(bar.to), bar.goesBefore, bar.goesAfter])

  it('is one stretch with nobody away, going on past both edges', () => {
    expect(shown([])).toEqual([[0, 14, true, true]])
  })

  it('ends in the middle of the day he leaves and starts in the middle of the day he returns', () => {
    expect(shown([at(3, 6)])).toEqual([
      [0, 3.5, true, false],
      [6.5, 14, false, true],
    ])
  })

  it('opens almost a whole day for an absence of one day', () => {
    expect(shown([at(3, 3)])).toEqual([
      [0, 3.04, true, false],
      [3.96, 14, false, true],
    ])
  })

  it('does not start or end at an edge an absence reaches past', () => {
    expect(shown([at(-4, 2), at(12, 20)])).toEqual([[2.5, 12.5, false, false]])
    expect(shown([at(-4, 20)])).toEqual([])
  })

  it('draws nothing on days out of the unit', () => {
    const scope = all(14).map((_, index) => index >= 2 && index < 10)
    expect(shown([at(4, 5)], 14, scope)).toEqual([
      [2, 4.5, false, false],
      [5.5, 10, false, false],
    ])
  })
})

describe('the pill of a leave with a sign', () => {
  const edges = (span: DaySpan, absences: DaySpan[] = [span]) => {
    const { from, to, goesBefore, goesAfter } = signEdges(span, absences, 14)
    return [round2(from), round2(to), goesBefore, goesAfter]
  }

  it('sits inside the opening of its absence', () => {
    expect(edges(at(3, 6))).toEqual([3.58, 6.42, false, false])
    expect(edges(at(3, 3))).toEqual([3.06, 3.94, false, false])
  })

  it('reaches near the edge of its day where another absence touches it', () => {
    expect(edges(at(3, 6), [at(1, 6)])).toEqual([3.1, 6.42, false, false])
    expect(edges(at(3, 6), [at(3, 9)])).toEqual([3.58, 6.9, false, false])
  })

  it('goes on past an edge of the days', () => {
    expect(edges(at(-2, 6))).toEqual([0, 6.42, true, false])
    expect(edges(at(3, 30))).toEqual([3.58, 14, false, true])
  })
})

describe('two things on the same day', () => {
  it('keeps the first on the row and puts what overlaps it in a line below', () => {
    expect(lanesOf([at(0, 3), at(2, 5), at(6, 7)])).toEqual([0, 1, 0])
  })

  it('keeps off the row what may not stand on it', () => {
    expect(lanesOf([at(0, 1), at(4, 4)], (index) => index === 1)).toEqual([0, 1])
  })
})

describe('the lines of a row', () => {
  const placed = [
    { span: { start: 2, end: 4 }, lane: 0 },
    { span: { start: 20, end: 20 }, lane: 1 },
  ]

  it('are as many as the days in sight ask for, whatever is read beside them (D-562)', () => {
    expect(linesInSight(placed, { start: 0, end: 13 })).toBe(1)
    expect(linesInSight(placed, { start: 7, end: 20 })).toBe(2)
    expect(linesInSight(placed, { start: 21, end: 34 })).toBe(1)
    expect(linesInSight([], { start: 0, end: 13 })).toBe(1)
  })
})
