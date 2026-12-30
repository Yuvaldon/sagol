import { describe, expect, it } from 'vitest'
import { countAt, countThatFits, dayWidth, mostDays, namesWidth, pinchedWidth, restIndex, settledIndex, shortName } from './fit'

const WIDTHS = Array.from({ length: 71 }, (_, index) => 360 + index)
const NAMES = 116

describe('whole days between the names and the edge of the screen (D-511, G2 and G3)', () => {
  it('shows from a week up to as many days as still show their dates', () => {
    // The names' column at each phone's width, as the longest usual name makes it.
    expect(mostDays(360 - NAMES)).toBe(13)
    expect(mostDays(390 - NAMES)).toBe(15)
    expect(mostDays(412 - NAMES)).toBe(16)
    expect(mostDays(40)).toBe(7)
    expect(mostDays(4000)).toBe(31)
  })

  it('gives every count of days the whole room, with nothing left over, at every width of a phone', () => {
    for (const width of WIDTHS) {
      const free = width - NAMES
      for (let count = 7; count <= mostDays(free); count += 1) {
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
    expect(countThatFits(14, 390 - NAMES)).toBe(14)
    expect(countThatFits(14, 360 - NAMES)).toBe(13)
    expect(countThatFits(3, 390 - NAMES)).toBe(7)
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
    expect(countAt(free / 9.4, free)).toBe(9)
    expect(countAt(free / 9.6, free)).toBe(10)
    expect(countAt(200, free)).toBe(7)
    expect(countAt(2, free)).toBe(15)
  })

  it('keeps the day under the fingers in its place: the first day in sight is the whole day that moves it least', () => {
    // Day 10.5 was 105 pixels from the names; at 30 pixels a day it stays near there from day 7.
    expect(settledIndex(10.5, 105, 30, 35, 9)).toBe(7)
    expect(settledIndex(1, 200, 30, 35, 9)).toBe(0)
    expect(settledIndex(34, 0, 30, 35, 9)).toBe(26)
  })

  it('follows the fingers freely between the two ends, and less and less past them', () => {
    const free = 280
    expect(pinchedWidth(20, 1.5, free)).toBe(30)
    const widest = free / 7
    expect(pinchedWidth(widest, 2, free)).toBeGreaterThan(widest)
    expect(pinchedWidth(widest, 20, free)).toBeLessThanOrEqual(widest * 1.08)
    const narrowest = free / 16
    expect(pinchedWidth(narrowest, 0.5, free)).toBeLessThan(narrowest)
    expect(pinchedWidth(narrowest, 0.01, free)).toBeGreaterThanOrEqual(narrowest * 0.92)
  })
})

describe('the column of the names', () => {
  it('is as wide as the longest name with its margins, within a third of the screen', () => {
    expect(namesWidth([60, 82, 71], 390)).toBe(82 + 34)
    expect(namesWidth([20], 390)).toBe(80)
    expect(namesWidth([300], 390)).toBeCloseTo(390 * 0.33 + 34, 6)
    expect(namesWidth([], 390)).toBe(120)
  })

  it('shortens a family name to its first letter, as a phone’s contacts do, and leaves a single name whole', () => {
    expect(shortName('אלכסנדר', 'בן שושן')).toBe('אלכסנדר ב׳')
    expect(shortName('אלכסנדר', '')).toBe('אלכסנדר')
  })
})
