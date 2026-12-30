import { CalendarDate } from '@contracts'
import { addDays } from '@domain'
import { describe, expect, it } from 'vitest'
import { dayPartOf, nextMove, whenOf } from './nextMove'
import type { MyDay } from './workflow'

// The sentence of "היום" (D-522): when the soldier leaves or returns next, and how a day is said. Test data only.

const TODAY = CalendarDate.parse('2026-11-11')

/** Days from the day before today, one letter each: `b` on base, `h` at home by the round, `a` away, `p` a request that waits. */
function days(letters: string, from = addDays(TODAY, -1)): MyDay[] {
  const states = { b: 'base', h: 'round', a: 'away', p: 'pending' } as const
  return [...letters].map((letter, index) => ({
    date: addDays(from, index),
    state: letter === 'h' || letter === 'a' || letter === 'p' ? states[letter] : 'base',
    leave_id: null,
    type_id: null,
  }))
}

describe('the next move of a soldier (D-522)', () => {
  it('is the first day away of whoever is present, over the days a request waits for', () => {
    expect(nextMove(days('bbppah'), TODAY)).toEqual({ move: 'out', when: { kind: 'in', days: 3, day: '2026-11-14' }, then: null })
  })

  it('is the last day of the absence of whoever is away, though its leaves change on the way', () => {
    expect(nextMove(days('hhhaab'), TODAY)).toEqual({ move: 'back', when: { kind: 'in', days: 3, day: '2026-11-14' }, then: null })
  })

  it('says the return with it on the day of leaving', () => {
    expect(nextMove(days('bhhhb'), TODAY)).toEqual({ move: 'out', when: { kind: 'today' }, then: { move: 'back', when: { kind: 'in', days: 2, day: '2026-11-13' } } })
    expect(nextMove(days('bhb'), TODAY)).toEqual({ move: 'out', when: { kind: 'today' }, then: { move: 'back', when: { kind: 'today' } } })
  })

  it('says the next leaving with it on the day of return', () => {
    expect(nextMove(days('hhbbh' + 'b'), TODAY)).toEqual({ move: 'back', when: { kind: 'today' }, then: { move: 'out', when: { kind: 'in', days: 3, day: '2026-11-14' } } })
  })

  it('is nothing where nothing is known: no leave ahead, or an absence with no end in sight', () => {
    expect(nextMove(days('bbbb'), TODAY)).toBeNull()
    expect(nextMove(days('hhhh'), TODAY)).toBeNull()
    expect(nextMove([], TODAY)).toBeNull()
  })
})

describe('how a day is said', () => {
  it('is today, tomorrow, in so many days up to a week, and then its date', () => {
    expect(whenOf(TODAY, TODAY)).toEqual({ kind: 'today' })
    expect(whenOf(TODAY, addDays(TODAY, 1))).toEqual({ kind: 'tomorrow' })
    expect(whenOf(TODAY, addDays(TODAY, 2))).toEqual({ kind: 'in', days: 2, day: '2026-11-13' })
    expect(whenOf(TODAY, addDays(TODAY, 6))).toEqual({ kind: 'in', days: 6, day: '2026-11-17' })
    // A week on, the weekday would name today's own again.
    expect(whenOf(TODAY, addDays(TODAY, 7))).toEqual({ kind: 'on', day: '2026-11-18' })
  })

  it('greets by the part of the day', () => {
    expect([0, 4, 5, 11, 12, 16, 17, 21, 22, 23].map(dayPartOf)).toEqual(['night', 'night', 'morning', 'morning', 'noon', 'noon', 'evening', 'evening', 'night', 'night'])
  })
})
