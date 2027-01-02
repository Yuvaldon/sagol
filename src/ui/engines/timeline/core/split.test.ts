import { describe, expect, it } from 'vitest'
import { dragged, landed } from './split'

const LIMITS = { least: 20, most: 50, closes: 13, raises: 62 }

describe('the edge between the timeline and its day (D-596)', () => {
  it('stays where it was let go, within its limits', () => {
    expect(landed(37, LIMITS, true)).toEqual({ share: 37 })
    expect(landed(16, LIMITS, true)).toEqual({ share: 20 })
    expect(landed(58, LIMITS, true)).toEqual({ share: 50 })
  })

  it('closes the day at its end, and raises it at the other where it can rise', () => {
    expect(landed(12, LIMITS, true)).toBe('closes')
    expect(landed(63, LIMITS, true)).toBe('raises')
    expect(landed(63, LIMITS, false)).toEqual({ share: 50 })
  })

  it('follows a finger to nothing, and past its most only where there is somewhere to go', () => {
    expect([dragged(-4, LIMITS, true), dragged(30, LIMITS, true), dragged(80, LIMITS, true), dragged(80, LIMITS, false)]).toEqual([0, 30, 80, 50])
  })
})
