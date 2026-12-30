import { LeaveId, SoldierId, type CalendarDate } from '@contracts'
import { describe, expect, it } from 'vitest'
import type { BoardLeave } from '../board/leaves'
import { NewLeaveDraft } from './draft'
import { BoardMark } from './boardMark'
import { markedLeaveDraft, shownMark, toggledMark } from './mark'

// Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ONE = SoldierId.parse(uuid(1))
const TWO = SoldierId.parse(uuid(2))
const TODAY: CalendarDate = '2026-11-11'
const LATER: CalendarDate = '2026-11-12'
const away: BoardLeave = { id: LeaveId.parse(uuid(9)), status: 'approved', start_date: LATER, end_date: LATER, effect: 'unavailable', type: null, layer: 'round' }

describe('the marked soldier and the marked day (D-511, G5)', () => {
  it('marks, moves to another, and clears on a second press; each on its own', () => {
    const soldier = toggledMark(undefined, { soldier_id: ONE })
    expect(soldier).toEqual({ soldier_id: ONE })
    const both = toggledMark(soldier, { day: TODAY })
    expect(both).toEqual({ soldier_id: ONE, day: TODAY })
    expect(toggledMark(both, { soldier_id: TWO })).toEqual({ soldier_id: TWO, day: TODAY })
    expect(toggledMark(both, { soldier_id: ONE })).toEqual({ day: TODAY })
    expect(toggledMark({ day: TODAY }, { day: TODAY })).toBeUndefined()
  })

  it('shows who is present or away while a day is marked, one of them or everyone (D-515)', () => {
    const present = shownMark({ soldier_id: ONE, day: TODAY }, 'present')
    expect(present).toEqual({ soldier_id: ONE, day: TODAY, only: 'present' })
    expect(shownMark(present, 'away')).toEqual({ soldier_id: ONE, day: TODAY, only: 'away' })
    expect(shownMark(present, 'present')).toEqual({ soldier_id: ONE, day: TODAY })
    expect(shownMark({ soldier_id: ONE }, 'present')).toEqual({ soldier_id: ONE })
    expect(shownMark(undefined, 'present')).toBeUndefined()
  })

  it('goes on showing them on another day and with another soldier, and lets go with the day', () => {
    const held = { soldier_id: ONE, day: TODAY, only: 'away' } as const
    expect(toggledMark(held, { day: LATER })).toEqual({ soldier_id: ONE, day: LATER, only: 'away' })
    expect(toggledMark(held, { soldier_id: ONE })).toEqual({ day: TODAY, only: 'away' })
    expect(toggledMark(held, { day: TODAY })).toEqual({ soldier_id: ONE })
    expect(BoardMark.safeParse({ soldier_id: ONE, only: 'away' }).success).toBe(false)
  })
})

describe('what "+" fills from the marks (D-511, S4)', () => {
  const fill = (mark: Parameters<typeof markedLeaveDraft>[0], leaves: readonly BoardLeave[] = []) => markedLeaveDraft(mark, TODAY, leaves)

  it('fills the soldier, the day, or both', () => {
    expect(fill({ soldier_id: ONE })).toEqual({ soldier_id: ONE })
    expect(fill({ day: LATER })).toEqual({ start_date: LATER, end_date: LATER })
    expect(fill({ soldier_id: ONE, day: LATER })).toEqual({ soldier_id: ONE, start_date: LATER, end_date: LATER })
    expect(fill(undefined)).toBeNull()
  })

  it('leaves out a day that has passed, and one on which the marked soldier already has a leave', () => {
    expect(fill({ day: '2026-11-10' })).toBeNull()
    expect(fill({ soldier_id: ONE, day: LATER }, [away])).toEqual({ soldier_id: ONE })
  })

  it('is a draft an address can hold; one of its days alone is not', () => {
    expect(NewLeaveDraft.safeParse({ soldier_id: ONE }).success).toBe(true)
    expect(NewLeaveDraft.safeParse({ start_date: LATER }).success).toBe(false)
    expect(NewLeaveDraft.safeParse({}).success).toBe(false)
  })
})
