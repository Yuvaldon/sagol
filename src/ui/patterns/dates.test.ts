import { CalendarDate } from '@contracts'
import { describe, expect, it } from 'vitest'
import { daysShortText, daysSpanText } from './dates'

const day = (text: string) => CalendarDate.parse(text)

describe('the days of a leave as they are written everywhere (D-531)', () => {
  it('names the first and the last day by weekday and date', () => {
    expect(daysSpanText(day('2027-01-22'), day('2027-01-23'))).toBe('שישי 22.1 - שבת 23.1')
  })
  it('writes one day once', () => {
    expect(daysSpanText(day('2026-11-11'), day('2026-11-11'))).toBe('רביעי 11.11')
  })
  it('writes the same days in little room with a letter for the weekday', () => {
    expect(daysShortText(day('2027-01-12'), day('2027-01-14'))).toBe('ג׳ 12.1 - ה׳ 14.1')
    expect(daysShortText(day('2027-01-12'), day('2027-01-12'))).toBe('ג׳ 12.1')
  })
  it('says each month of a span that crosses into the next', () => {
    expect(daysSpanText(day('2026-11-29'), day('2026-12-01'))).toBe('ראשון 29.11 - שלישי 1.12')
  })
})
