import { describe, expect, it } from 'vitest'
import { dayAt, offsetAt, offsetOfDay, pinchStep, pinchedDay, scrollFor, type ScrollBox } from './zoom'

const LIMITS = { min: 24, max: 37 }
const HALF = (overshoot: number) => overshoot / 2

describe('a pinch on the timeline (D-501)', () => {
  it('scales the day with the fingers between the narrowest and the widest range, and gives past them', () => {
    expect(pinchedDay(37, 0.8, LIMITS, HALF)).toBeCloseTo(29.6)
    expect(pinchedDay(24, 1.25, LIMITS, HALF)).toBe(30)
    expect(pinchedDay(37, 1.2, LIMITS, HALF)).toBeCloseTo(37 + (44.4 - 37) / 2)
    expect(pinchedDay(24, 0.5, LIMITS, HALF)).toBe(18)
    expect(pinchedDay(24, 0, LIMITS, () => 100)).toBe(1)
  })

  it('steps the range only when the fingers end far enough apart or together', () => {
    expect(pinchStep(1.3, 1.25)).toBe('spread')
    expect(pinchStep(0.7, 1.25)).toBe('squeeze')
    expect(pinchStep(1.1, 1.25)).toBeNull()
    expect(pinchStep(0.9, 1.25)).toBeNull()
  })

  it('keeps the day between the fingers where it is, in either direction', () => {
    const rtl: ScrollBox = { left: 0, right: 412, rtl: true }
    const ltr: ScrollBox = { left: 0, right: 412, rtl: false }
    for (const [box, scroll] of [
      [rtl, -50],
      [ltr, 50],
    ] as const) {
      const x = 200
      const offset = offsetAt(x, box, scroll)
      const day = dayAt(offset, 124, 37)
      // The same day, at a narrower width, is put back under the same point.
      const next = scrollFor(offsetOfDay(day, 124, 24), x, box)
      expect(offsetAt(x, box, next)).toBeCloseTo(offsetOfDay(day, 124, 24))
      expect(dayAt(offsetAt(x, box, next), 124, 24)).toBeCloseTo(day)
    }
  })

  it('reads an RTL scroller from its inline start, the right edge of the screen', () => {
    const box: ScrollBox = { left: 0, right: 412, rtl: true }
    expect(offsetAt(412, box, 0)).toBe(0)
    expect(offsetAt(412, box, -100)).toBe(100)
    expect(dayAt(124 + 37 * 2.5, 124, 37)).toBeCloseTo(2.5)
  })
})
