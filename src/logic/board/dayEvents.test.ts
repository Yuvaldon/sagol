import { LeaveId, SoldierId, type CalendarDate } from '@contracts'
import { addDays } from '@domain'
import { describe, expect, it } from 'vitest'
import { boardPeople, dayEvents, dayRest, movementDays, moreOn, weekLanes, type DayGroup } from './dayEvents'
import type { BoardLeave } from './leaves'
import type { BoardItem } from './rows'

// Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const id = (n: number) => SoldierId.parse(uuid(n))
const FIRST: CalendarDate = '2026-11-01'
const nov = (day: number): CalendarDate => addDays(FIRST, day - 1)
const DAYS = Array.from({ length: 30 }, (_, index) => nov(index + 1))

let made = 0
const leave = (from: number, to: number, overrides: Partial<BoardLeave> = {}): BoardLeave => ({
  id: LeaveId.parse(uuid(1000 + made++)),
  status: 'approved',
  start_date: nov(from),
  end_date: nov(to),
  effect: 'unavailable',
  type: null,
  layer: 'round',
  ...overrides,
})
const REASON = { layer: 'request' } as const
const WAITS = { layer: 'request', status: 'pending' } as const

const row = (n: number, inScope = DAYS.map(() => true)): BoardItem => ({
  kind: 'soldier',
  key: id(n),
  soldier: { id: id(n), first_name: String(n), last_name: '' } as Extract<BoardItem, { kind: 'soldier' }>['soldier'],
  rank: null,
  unit: { kind: 'none' },
  inScope,
})
const model = (own: readonly (readonly BoardLeave[])[], items = own.map((_, index) => row(index + 1))) => {
  const leaves = new Map(own.map((held, index) => [id(index + 1), held] as const))
  const approved = new Map(own.map((held, index) => [id(index + 1), held.filter((one) => one.status === 'approved')] as const))
  return { days: DAYS, items, leaves, approved }
}
const people = (...own: readonly (readonly BoardLeave[])[]) => boardPeople(model(own))

/** A day's groups as text: `leaving: 1+2, 3` is one event of two and one of its own. */
const said = (groups: readonly DayGroup[]) =>
  groups.map((group) => `${group.kind}: ${group.rows.map((each) => each.events.map((event) => event.entry.soldier.first_name).join('+')).join(', ')}`)
const on = (held: ReturnType<typeof people>, day: number) => said(dayEvents(held, nov(day), 'covered'))

describe('who leaves, who returns and what waits on a day (D-517)', () => {
  it('leaves on the first day of an absence and returns on its last', () => {
    const held = people([leave(3, 6)])
    expect([2, 3, 4, 6, 7].map((day) => on(held, day))).toEqual([[], ['leaving: 1'], [], ['returning: 1'], []])
  })

  it('takes approved leaves that touch as one absence: nobody moves where one ends and the next begins', () => {
    const held = people([leave(3, 6), leave(7, 9, REASON)], [leave(3, 6), leave(6, 9, REASON)])
    expect([3, 6, 7, 9].map((day) => on(held, day))).toEqual([['leaving: 1+2'], [], [], ['returning: 1, 2']])
  })

  it('lists an absence of one day once, as leaving, and says that its soldier returns the same day', () => {
    const [group] = dayEvents(people([leave(5, 5)]), nov(5), 'covered')
    expect(group?.kind).toBe('leaving')
    expect(group?.rows[0]?.events[0]?.sameDay).toBe(true)
  })

  it('makes one event of the ordinary leaves of a day; a leave with a reason and a request always stand alone', () => {
    const held = people([leave(3, 6)], [leave(3, 8)], [leave(3, 6, REASON)], [leave(3, 6, WAITS)], [leave(3, 6, WAITS)])
    expect(on(held, 3)).toEqual(['waiting: 4, 5', 'leaving: 3, 1+2'])
    expect(on(held, 6)).toEqual(['waiting: 4, 5', 'returning: 3, 1'])
  })

  it('never counts a request that waits among who leaves or returns', () => {
    const held = people([leave(3, 6, WAITS)])
    expect([3, 4, 6, 7].map((day) => on(held, day))).toEqual([['waiting: 1'], ['waiting: 1'], ['waiting: 1'], []])
    expect([3, 4, 6].map((day) => said(dayEvents(held, nov(day), 'first')))).toEqual([['waiting: 1'], [], []])
  })

  it('names a soldier once on a day, by the leave with the reason', () => {
    const [group] = dayEvents(people([leave(3, 6), leave(3, 4, REASON)]), nov(3), 'covered')
    expect(group?.rows.flatMap((each) => each.events.map((event) => event.entry.leave.layer))).toEqual(['request'])
  })

  it('says nothing of a duty, which keeps its soldier present, nor of a day out of the unit', () => {
    expect(on(people([leave(3, 6, { ...REASON, effect: 'available' })]), 3)).toEqual([])
    const outside = boardPeople(model([[leave(3, 6)]], [row(1, DAYS.map((day) => day !== nov(3)))]))
    expect(on(outside, 3)).toEqual([])
    expect(on(outside, 6)).toEqual(['returning: 1'])
  })

  it('names a soldier who stands in two groups of the board once', () => {
    expect(on(boardPeople(model([[leave(3, 6)]], [row(1), row(1)])), 3)).toEqual(['leaving: 1'])
  })
})

describe('what was declined (D-537)', () => {
  const NO = { layer: 'request', status: 'rejected' } as const
  const withDeclined = (own: readonly (readonly BoardLeave[])[], refused: readonly (readonly BoardLeave[])[], items?: BoardItem[]) =>
    boardPeople({ ...model(own, items), declined: new Map(refused.map((held, index) => [id(index + 1), held] as const)) })

  it('stands once, on the day it was to begin, after whoever does move', () => {
    const held = withDeclined([[], [leave(5, 7)], [leave(5, 5, WAITS)]], [[leave(5, 7, NO)]])
    expect([4, 5, 6, 7].map((day) => on(held, day))).toEqual([[], ['waiting: 3', 'leaving: 2', 'declined: 1'], [], ['returning: 2']])
  })

  it('takes nobody away: its soldier is present on its days', () => {
    const held = withDeclined([[]], [[leave(5, 7, NO)]])
    expect(dayRest(held, nov(6)).present.map((each) => each.soldier.first_name)).toEqual(['1'])
  })

  it('is a day with something on it, each of several alone, and nothing where its soldier is out of sight', () => {
    const held = withDeclined([[], []], [[leave(5, 7, NO)], [leave(5, 6, NO)]])
    expect(movementDays(held, DAYS, nov(8)).map(({ day, groups }) => [day, said(groups)])).toEqual([[nov(5), ['declined: 1, 2']], [nov(8), []]])
    const outside = withDeclined([[]], [[leave(5, 7, NO)]], [row(1, DAYS.map((day) => day !== nov(5)))])
    expect(on(outside, 5)).toEqual([])
  })
})

describe('the others of a day (D-517)', () => {
  it('splits who did not move into present and home; one who waits is still present', () => {
    const held = people([leave(3, 6)], [leave(1, 9, REASON)], [], [leave(3, 6, WAITS)])
    const names = (day: number) => {
      const { present, home } = dayRest(held, nov(day))
      return { present: present.map((each) => each.soldier.first_name), home: home.map((each) => each.entry.soldier.first_name) }
    }
    expect(names(3)).toEqual({ present: ['3', '4'], home: ['2'] })
    expect(names(4)).toEqual({ present: ['3', '4'], home: ['1', '2'] })
    expect(dayRest(held, nov(4)).home[1]?.entry.leave.layer).toBe('request')
  })
})

describe('the days with movement (D-517)', () => {
  it('keeps the days on which someone moves or asks, and today even when nobody does', () => {
    const held = people([leave(3, 6)], [leave(10, 12, WAITS)])
    expect(movementDays(held, DAYS, nov(8)).map(({ day, groups }) => [day, said(groups)])).toEqual([
      [nov(3), ['leaving: 1']],
      [nov(6), ['returning: 1']],
      [nov(8), []],
      [nov(10), ['waiting: 2']],
    ])
  })
})

describe('what a week of the calendar draws (D-517)', () => {
  const week = DAYS.slice(0, 7)
  const drawn = (held: ReturnType<typeof people>) =>
    weekLanes(held, week).map(({ entry, first, last, lane, before, after }) => [entry.soldier.first_name, first, last, lane, before, after])

  it('draws a leave with a reason and what waits over their days, never the ordinary leaves', () => {
    const held = people([leave(1, 7)], [leave(2, 4, REASON)], [leave(4, 9, WAITS)], [leave(5, 5, REASON)])
    expect(drawn(held)).toEqual([
      ['2', 1, 3, 0, false, false],
      ['3', 3, 6, 1, false, true],
      ['4', 4, 4, 0, false, false],
    ])
  })

  it('counts on each day what the lines have no room for', () => {
    const lanes = weekLanes(people([leave(2, 4, REASON)], [leave(2, 2, REASON)], [leave(2, 3, WAITS)]), week)
    expect([1, 2, 3, 4].map((day) => moreOn(lanes, day, 1))).toEqual([2, 1, 0, 0])
    expect(moreOn(lanes, 1, 2)).toBe(1)
  })

  it('leaves out a leave on the days its soldier is out of the unit', () => {
    const outside = boardPeople(model([[leave(1, 7, REASON)]], [row(1, DAYS.map((day) => day >= nov(5)))]))
    expect(drawn(outside)).toEqual([['1', 4, 6, 0, false, false]])
  })
})
