import { describe, expect, it } from 'vitest'
import { moveText } from './moveText'

// The words of the next move (D-522). Test data only.

describe('the sentence under the greeting (D-522)', () => {
  it('says each form of a day', () => {
    expect(moveText({ move: 'out', when: { kind: 'tomorrow' }, then: null })).toBe('יוצא מחר')
    expect(moveText({ move: 'out', when: { kind: 'in', days: 2, day: '2027-01-08' }, then: null })).toBe('יוצא בעוד יומיים, ביום שישי')
    expect(moveText({ move: 'out', when: { kind: 'in', days: 3, day: '2027-01-08' }, then: null })).toBe('יוצא בעוד 3 ימים, ביום שישי')
    expect(moveText({ move: 'back', when: { kind: 'on', day: '2027-02-09' }, then: null })).toBe('חוזר ביום שלישי, 9.2')
  })

  it('says the return on the day of leaving, by its weekday alone', () => {
    const then = { move: 'back', when: { kind: 'in', days: 3, day: '2027-01-08' } } as const
    expect(moveText({ move: 'out', when: { kind: 'today' }, then })).toBe('יוצא היום, חוזר ביום שישי')
    expect(moveText({ move: 'back', when: { kind: 'today' }, then: null })).toBe('חוזר היום')
  })
})
