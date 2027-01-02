import { describe, expect, it } from 'vitest'
import { askedDays, coversDay, heldRange, pressedRange } from './markedDays'

const TODAY = '2026-11-11'

describe('a range marked on the calendar (D-560)', () => {
  it('begins on the day that was held, and ends on the one pressed after it, whichever is earlier', () => {
    const held = heldRange('2026-11-12')
    expect(held).toEqual({ from: '2026-11-12', to: null })
    expect(pressedRange(held, '2026-11-15')).toEqual({ from: '2026-11-12', to: '2026-11-15' })
    expect(pressedRange(held, '2026-11-09')).toEqual({ from: '2026-11-09', to: '2026-11-12' })
    expect(pressedRange(held, '2026-11-12')).toEqual({ from: '2026-11-12', to: '2026-11-12' })
  })

  it('covers the day that was held alone until it has an end', () => {
    expect(['2026-11-12', '2026-11-13'].map((day) => coversDay(heldRange('2026-11-12'), day))).toEqual([true, false])
    expect(['2026-11-11', '2026-11-12', '2026-11-15', '2026-11-16'].map((day) => coversDay({ from: '2026-11-12', to: '2026-11-15' }, day))).toEqual([false, true, true, false])
    expect(coversDay(null, '2026-11-12')).toBe(false)
  })

  it('asks for its days from today on, and for the chosen day when there is none or it has passed', () => {
    expect(askedDays('2026-11-12', '2026-11-15', TODAY)).toEqual({ start_date: '2026-11-12', end_date: '2026-11-15' })
    expect(askedDays('2026-11-09', '2026-11-13', TODAY)).toEqual({ start_date: TODAY, end_date: '2026-11-13' })
    expect(askedDays('2026-11-02', '2026-11-05', TODAY)).toEqual({ start_date: TODAY, end_date: TODAY })
    expect(askedDays('2026-11-14', null, TODAY)).toEqual({ start_date: '2026-11-14', end_date: '2026-11-14' })
    expect(askedDays(null, null, TODAY)).toEqual({ start_date: TODAY, end_date: TODAY })
  })
})
