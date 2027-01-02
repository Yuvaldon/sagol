import type { CalendarDate, LeaveId, SheetRowFacts, SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { boardDifferences, lostRows, type BoardDay } from './compare'
import type { SheetSoldier, SheetState } from './plan'

const day = (date: string) => `2027-01-${date}` as CalendarDate
const DATES = ['03', '04', '05', '06', '07'].map(day)
const dan: SheetSoldier = {
  soldier_id: 'dan' as SoldierId,
  sheet_name: 'דן גל',
  is_marked: true,
  is_overruled: false,
  serves: [{ valid_from: day('03'), valid_to: day('07') }],
  leaves: [{ id: 'a' as LeaveId, start_date: day('04'), end_date: day('05'), is_away: true }, { id: 'b' as LeaveId, start_date: day('06'), end_date: day('07'), is_away: false }],
}
const board = (...days: BoardDay[]) => ({ dates: DATES, people: new Map([['דן גל', days]]) })

describe('boardDifferences (D-600)', () => {
  it('finds none where every day is the same', () => {
    expect(boardDifferences([dan], board('present', 'away', 'away', 'present', 'present'))).toEqual([])
  })

  it('tells the days that differ run by run, and what the app says', () => {
    expect(boardDifferences([dan], board('away', 'present', 'present', 'present', 'away'))).toEqual([
      { kind: 'days', soldier_id: 'dan', start_date: day('03'), end_date: day('03'), away: false },
      { kind: 'days', soldier_id: 'dan', start_date: day('04'), end_date: day('05'), away: true },
      { kind: 'days', soldier_id: 'dan', start_date: day('07'), end_date: day('07'), away: false },
    ])
  })

  it('takes a day it cannot read as one that differs', () => {
    expect(boardDifferences([dan], board('present', 'away', 'unknown', 'unknown', 'present'))).toMatchObject([
      { start_date: day('05'), end_date: day('05'), away: true },
      { start_date: day('06'), end_date: day('06'), away: false },
    ])
  })

  it('says nothing of a day on which the soldier does not serve', () => {
    expect(boardDifferences([{ ...dan, serves: [{ valid_from: day('04'), valid_to: day('06') }] }], board('away', 'away', 'away', 'present', 'none'))).toEqual([])
  })

  it('tells of someone the sheet does not count, once', () => {
    expect(boardDifferences([dan], board('none', 'none', 'none', 'none', 'none'))).toEqual([{ kind: 'not_called_up', soldier_id: 'dan' }])
  })
})

describe('lostRows (D-600)', () => {
  const facts = (name: string, date: string): SheetRowFacts => ({ name, start_date: day(date), end_date: day(date), status: 'approved' })
  const state = (rows: readonly (readonly [number, SheetRowFacts, string | null])[]): SheetState => ({
    rows: rows.map(([row, what, leave_id]) => ({ row, leave_id, facts: what })),
    people: [],
    free: [],
    days: { start_date: day('03'), end_date: day('07') },
  })
  const before = state([[2, facts('א', '03'), null], [3, facts('ב', '04'), null], [4, facts('ג', '05'), 'ours']])

  it('finds a row of someone else’s that is gone, and not one that moved or that was edited', () => {
    const ours = new Set(['ours'])
    expect(lostRows(before, state([[2, facts('א', '03'), null], [3, facts('ד', '04'), 'new']]), new Set(['ours', 'new']), new Set())).toEqual([facts('ב', '04')])
    expect(lostRows(before, state([[7, facts('ב', '04'), null], [8, facts('א', '03'), null]]), ours, new Set())).toEqual([])
    expect(lostRows(before, state([[2, facts('א', '03'), null], [3, facts('ב', '06'), null]]), ours, new Set())).toEqual([])
  })

  it('does not count a row that was taken over in the same write', () => {
    expect(lostRows(before, state([[2, facts('א', '03'), null], [3, facts('ב', '04'), 'new']]), new Set(['ours', 'new']), new Set([3]))).toEqual([])
  })
})
