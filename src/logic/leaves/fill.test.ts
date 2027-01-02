import { SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { askedHere, marksInSight } from './fill'

describe('where the marks fill a new leave (D-511, S4)', () => {
  it('fills it on the timeline alone: a mark out of sight fills nothing', () => {
    expect(marksInSight('board', 'timeline')).toBe(true)
    expect(marksInSight('board', 'calendar')).toBe(false)
    expect(marksInSight('today', 'timeline')).toBe(false)
  })
})

const DANA = SoldierId.parse('00000000-0000-4000-8000-000000000001')
const NOAM = SoldierId.parse('00000000-0000-4000-8000-000000000002')
const board = { marked: null, markedDay: undefined, first: null, last: null, whose: null, today: '2026-11-11' } as const

describe('what a new request starts with from the board in sight (D-536)', () => {
  it('is the days and the soldier marked on it', () => {
    const marked = { soldier_id: DANA, start_date: '2026-11-15', end_date: '2026-11-17' } as const
    expect(askedHere({ ...board, marked, first: '2026-11-12', whose: NOAM })).toEqual({ marked: DANA, days: { start_date: '2026-11-15', end_date: '2026-11-17' }, draft: marked })
  })

  it('is the day chosen and whose calendar it is, and today with neither', () => {
    expect(askedHere({ ...board, first: '2026-11-12', last: '2026-11-14', whose: NOAM }).draft).toEqual({ soldier_id: NOAM, start_date: '2026-11-12', end_date: '2026-11-14' })
    expect(askedHere(board)).toEqual({ marked: undefined, days: { start_date: '2026-11-11', end_date: '2026-11-11' }, draft: { start_date: '2026-11-11', end_date: '2026-11-11' } })
  })

  it('keeps the marked day of a soldier who is away on it', () => {
    expect(askedHere({ ...board, marked: { soldier_id: DANA }, markedDay: '2026-11-13' }).draft).toEqual({ soldier_id: DANA, start_date: '2026-11-13', end_date: '2026-11-13' })
  })
})
