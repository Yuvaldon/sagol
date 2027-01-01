import { describe, expect, it } from 'vitest'
import { countAt, countThatFits, dayWidth, leadFor, mostDays, namesWidth, pinchedWidth, restIndex, settledIndex, shortName } from './fit'

const WIDTHS = Array.from({ length: 71 }, (_, index) => 360 + index)
const NAMES = 110
const [TWO_WEEKS, FOUR_WEEKS] = [{ fewest: 3, most: 14 }, { fewest: 3, most: 28 }]

describe('whole days between the names and the edge of the screen (D-511, G2 and G3)', () => {
  it('shows from three days up to the most the board gives, on every phone with names of a usual length (D-539)', () => {
    for (const width of WIDTHS) expect(mostDays(width - NAMES, TWO_WEEKS)).toBe(14)
    expect(mostDays(932 - NAMES, FOUR_WEEKS)).toBe(28)
    expect(mostDays(4000, FOUR_WEEKS)).toBe(28)
  })

  it('shows fewer where their dates would not fit, and never fewer than three', () => {
    expect(mostDays(320 - NAMES, TWO_WEEKS)).toBe(12)
    expect(mostDays(40, TWO_WEEKS)).toBe(3)
  })

  it('gives every count of days the whole room, with nothing left over, at every width of a phone', () => {
    for (const width of WIDTHS) {
      const free = width - NAMES
      for (let count = 3; count <= mostDays(free, TWO_WEEKS); count += 1) {
        const day = dayWidth(count, free)
        expect(day * count).toBeCloseTo(free, 6)
        expect(day).toBeGreaterThanOrEqual(17.5)
        // Every first day a scroll can rest on leaves the last day in sight whole.
        for (let lead = 0; lead < 7; lead += 1) {
          const edge = (lead + count) * day - lead * day
          expect(edge).toBeCloseTo(free, 6)
        }
      }
    }
  })

  it('keeps the count asked for where it fits, and the most that fit where it does not', () => {
    expect(countThatFits(14, 390 - NAMES, TWO_WEEKS)).toBe(14)
    expect(countThatFits(14, 320 - NAMES, TWO_WEEKS)).toBe(12)
    expect(countThatFits(20, 390 - NAMES, TWO_WEEKS)).toBe(14)
    expect(countThatFits(1, 390 - NAMES, TWO_WEEKS)).toBe(3)
  })
})

describe('where a scroll and a pinch rest', () => {
  it('rests a scroll on the nearest day, never past the days there are', () => {
    expect(restIndex(41, 20, 35, 14)).toBe(2)
    expect(restIndex(51, 20, 35, 14)).toBe(3)
    expect(restIndex(-5, 20, 35, 14)).toBe(0)
    expect(restIndex(10_000, 20, 35, 14)).toBe(21)
  })

  it('lands a pinch on the number of whole days nearest to its width', () => {
    const free = 274
    expect(countAt(free / 9.4, free, TWO_WEEKS)).toBe(9)
    expect(countAt(free / 9.6, free, TWO_WEEKS)).toBe(10)
    expect(countAt(free / 4.2, free, TWO_WEEKS)).toBe(4)
    expect(countAt(200, free, TWO_WEEKS)).toBe(3)
    expect(countAt(2, free, TWO_WEEKS)).toBe(14)
  })

  it('keeps the day under the fingers in its place: the first day in sight is the whole day that moves it least', () => {
    // Day 10.5 was 105 pixels from the names; at 30 pixels a day it stays near there from day 7.
    expect(settledIndex(10.5, 105, 30, 35, 9)).toBe(7)
    expect(settledIndex(1, 200, 30, 35, 9)).toBe(0)
    expect(settledIndex(34, 0, 30, 35, 9)).toBe(26)
  })

  it('follows the fingers freely between the two ends, and less and less past them', () => {
    const free = 280
    expect(pinchedWidth(20, 1.5, free, TWO_WEEKS)).toBe(30)
    const widest = free / 3
    expect(pinchedWidth(widest, 2, free, TWO_WEEKS)).toBeGreaterThan(widest)
    expect(pinchedWidth(widest, 20, free, TWO_WEEKS)).toBeLessThanOrEqual(widest * 1.08)
    const narrowest = free / 14
    expect(pinchedWidth(narrowest, 0.5, free, TWO_WEEKS)).toBeLessThan(narrowest)
    expect(pinchedWidth(narrowest, 0.01, free, TWO_WEEKS)).toBeGreaterThanOrEqual(narrowest * 0.92)
  })
})

describe('the column of the names', () => {
  it('is as wide as the longest name with its margins, within a third of the screen', () => {
    expect(namesWidth([60, 82, 71], 390, 14)).toBe(82 + 28)
    expect(namesWidth([20], 390, 14)).toBe(80)
    expect(namesWidth([300], 430, 14)).toBeCloseTo(430 * 0.33 + 28, 6)
    expect(namesWidth([], 390, 14)).toBe(120)
  })

  it('leaves room for two weeks on every phone, however long the names are (D-539)', () => {
    for (const width of WIDTHS) expect(mostDays(width - Math.ceil(namesWidth([300], width, 14)), TWO_WEEKS)).toBe(14)
    expect(mostDays(740 - Math.ceil(namesWidth([300], 740, 28)), FOUR_WEEKS)).toBe(28)
  })

  it('shortens a family name to its first letter, as a phone’s contacts do, and leaves a single name whole', () => {
    expect(shortName('אלכסנדר', 'בן שושן')).toBe('אלכסנדר ב׳')
    expect(shortName('אלכסנדר', '')).toBe('אלכסנדר')
  })

  it('keeps the first day as the range changes, unless that would drop the day the reader is on (D-539)', () => {
    // A week from index 7, today at 10: three days from the first would end before it, so they start on it.
    expect(leadFor(7, { from: 7, to: 3 }, 10, 60)).toBe(10)
    expect(leadFor(7, { from: 7, to: 3 }, 9, 60)).toBe(7)
    expect(leadFor(10, { from: 3, to: 7 }, 10, 60)).toBe(10)
    // Scrolled away from it, there is nothing to keep.
    expect(leadFor(21, { from: 7, to: 3 }, 10, 60)).toBe(21)
    expect(leadFor(7, { from: 7, to: 3 }, null, 60)).toBe(7)
    // And the last day there is stays the last in sight.
    expect(leadFor(50, { from: 10, to: 3 }, 59, 60)).toBe(57)
  })
})
