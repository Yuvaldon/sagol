import { LeaveId, SoldierId, type CalendarDate } from '@contracts'
import { describe, expect, it } from 'vitest'
import type { RoundMove } from '../leaves/move'
import type { BoardLeave } from './leaves'
import { boardPress, byPrecedence, freeForLeave, isAwayOn, leaveOnDay, rowPresence } from './presence'

// Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const SOLDIER = SoldierId.parse(uuid(1))
const TODAY: CalendarDate = '2026-11-11'

function leave(n: number, start_date: CalendarDate, end_date: CalendarDate, overrides: Partial<BoardLeave> = {}): BoardLeave {
  return { id: LeaveId.parse(uuid(n)), status: 'approved', start_date, end_date, effect: 'unavailable', type: null, layer: 'request', ...overrides }
}
const round = (n: number, start: CalendarDate, end: CalendarDate, overrides: Partial<BoardLeave> = {}) => leave(n, start, end, { layer: 'round', ...overrides })
const NO_MOVES = new Map<LeaveId, RoundMove>()

describe('what a row of the board says of its soldier (D-511, G1 and R1)', () => {
  it('leaves an ordinary turn at home unsigned, and signs a leave with a reason', () => {
    const row = rowPresence([round(1, '2026-11-08', '2026-11-10'), leave(2, '2026-11-20', '2026-11-21')], NO_MOVES)
    expect(row.absences).toEqual([
      { start_date: '2026-11-08', end_date: '2026-11-10' },
      { start_date: '2026-11-20', end_date: '2026-11-21' },
    ])
    expect(row.signs.map((sign) => [sign.leave.id, sign.kind])).toEqual([[uuid(2), 'reason']])
  })

  it('makes leaves that touch or overlap one absence', () => {
    const row = rowPresence([round(1, '2026-11-08', '2026-11-10'), leave(2, '2026-11-11', '2026-11-12'), leave(3, '2026-11-12', '2026-11-14')], NO_MOVES)
    expect(row.absences).toEqual([{ start_date: '2026-11-08', end_date: '2026-11-14' }])
  })

  it('counts a waiting request as present, and signs it as waiting', () => {
    const row = rowPresence([leave(1, '2026-11-12', '2026-11-13', { status: 'pending' })], NO_MOVES)
    expect(row.absences).toEqual([])
    expect(row.signs).toMatchObject([{ kind: 'waiting', start_date: '2026-11-12', end_date: '2026-11-13' }])
  })

  it('signs only the days a waiting move changes: those it adds and those it gives back', () => {
    const moved = round(1, '2026-11-10', '2026-11-14', { status: 'pending' })
    const moves = new Map([[moved.id, { from: { start_date: '2026-11-08', end_date: '2026-11-12' }, to: { start_date: '2026-11-10', end_date: '2026-11-14' } }]])
    const row = rowPresence([moved], moves)
    expect(row.absences).toEqual([{ start_date: '2026-11-10', end_date: '2026-11-12' }])
    expect(row.signs).toMatchObject([
      { kind: 'given_back', start_date: '2026-11-08', end_date: '2026-11-09' },
      { kind: 'waiting', start_date: '2026-11-13', end_date: '2026-11-14' },
    ])
  })

  it('signs a whole move whose days share none with where it came from', () => {
    const moved = round(1, '2026-11-20', '2026-11-22', { status: 'pending' })
    const moves = new Map([[moved.id, { from: { start_date: '2026-11-08', end_date: '2026-11-10' }, to: { start_date: '2026-11-20', end_date: '2026-11-22' } }]])
    expect(rowPresence([moved], moves)).toMatchObject({
      absences: [],
      signs: [
        { kind: 'given_back', start_date: '2026-11-08', end_date: '2026-11-10' },
        { kind: 'waiting', start_date: '2026-11-20', end_date: '2026-11-22' },
      ],
    })
  })

  it('signs the days asked for on an approved leave that stands on its own days (D-557, D-587)', () => {
    const asked = (start_date: CalendarDate, end_date: CalendarDate) => rowPresence([leave(1, '2026-11-10', '2026-11-12', { asked: { start_date, end_date } })], NO_MOVES)
    const away = [{ start_date: '2026-11-10', end_date: '2026-11-12' }]
    expect(asked('2026-11-10', '2026-11-14')).toMatchObject({ absences: away, signs: [{ kind: 'reason', end_date: '2026-11-12' }, { kind: 'waiting', start_date: '2026-11-13', end_date: '2026-11-14' }] })
    expect(asked('2026-11-10', '2026-11-11')).toMatchObject({ absences: away, signs: [{ kind: 'reason', end_date: '2026-11-11' }, { kind: 'given_back', start_date: '2026-11-12' }] })
    expect(asked('2026-11-20', '2026-11-21')).toMatchObject({ absences: away, signs: [{ kind: 'reason', start_date: '2026-11-10', end_date: '2026-11-12' }, { kind: 'waiting', start_date: '2026-11-20' }] })
  })

  it('signs a duty, which keeps its soldier present', () => {
    const row = rowPresence([leave(1, '2026-11-12', '2026-11-12', { effect: 'available' })], NO_MOVES)
    expect(row.absences).toEqual([])
    expect(row.signs).toMatchObject([{ kind: 'duty' }])
  })
})

describe('who is away on a day', () => {
  it('counts the first and the last day of an absence, and no day after', () => {
    const presence = { absences: [{ start_date: '2026-11-10', end_date: '2026-11-12' }], signs: [] } as const
    expect(['2026-11-09', '2026-11-10', '2026-11-12', '2026-11-13'].map((day) => isAwayOn(presence, day))).toEqual([false, true, true, false])
  })
})

describe('which leave a day belongs to', () => {
  it('takes the waiting one, then the one with a reason, then the round, then a duty', () => {
    const all = [leave(1, TODAY, TODAY, { effect: 'available' }), round(2, TODAY, TODAY), leave(3, TODAY, TODAY), leave(4, TODAY, TODAY, { status: 'pending' })]
    expect([4, 3, 2, 1].map((count) => leaveOnDay(all.slice(0, count), TODAY)?.id)).toEqual([uuid(4), uuid(3), uuid(2), uuid(1)])
    expect(leaveOnDay(all, '2026-11-12')).toBeNull()
    expect(byPrecedence(all).map((leave) => leave.id)).toEqual([uuid(4), uuid(3), uuid(2), uuid(1)])
  })
})

describe('what a press on a day starts (D-511, G6)', () => {
  const press = (overrides: Partial<Parameters<typeof boardPress>[0]> = {}) =>
    boardPress({ soldierId: SOLDIER, day: TODAY, today: TODAY, leave: null, mayAct: () => true, mayAsk: true, ...overrides })

  it('opens the leave of a day away, for whoever may act on it', () => {
    expect(press({ leave: round(1, TODAY, TODAY) })).toEqual({ kind: 'leave', leaveId: uuid(1) })
  })

  it('only marks the row for whoever may not act on the leave', () => {
    expect(press({ leave: leave(1, TODAY, TODAY), mayAct: () => false })).toEqual({ kind: 'mark' })
  })

  it('starts a new leave on a day present, from today on, with the soldier and the day', () => {
    expect(press()).toEqual({ kind: 'new', draft: { soldier_id: SOLDIER, start_date: TODAY, end_date: TODAY } })
  })

  it('starts nothing on a day present that has passed, or of a soldier one may not ask for', () => {
    expect(press({ day: '2026-11-10' })).toEqual({ kind: 'none' })
    expect(press({ mayAsk: false })).toEqual({ kind: 'none' })
  })
})

describe('which days a new leave may take', () => {
  it('takes days from today on that hold no leave away and no request', () => {
    const leaves = [leave(1, '2026-11-13', '2026-11-14', { status: 'pending' }), leave(2, '2026-11-16', '2026-11-16', { effect: 'available' })]
    const free = (start_date: CalendarDate, end_date: CalendarDate = start_date) => freeForLeave({ start_date, end_date }, leaves, TODAY)
    expect(free('2026-11-10')).toBe(false)
    expect(free(TODAY, '2026-11-12')).toBe(true)
    expect(free('2026-11-12', '2026-11-13')).toBe(false)
    expect(free('2026-11-15', '2026-11-17')).toBe(true)
  })
})
