import { LeaveId, SoldierId, type CalendarDate } from '@contracts'
import { describe, expect, it } from 'vitest'
import type { BoardLeave } from './leaves'
import { awayOnDay, countOnDay, itemsOnDay } from './onDay'
import type { BoardItem } from './rows'

// Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const id = (n: number) => SoldierId.parse(uuid(n))
const DAY: CalendarDate = '2026-11-11'

const leave = (n: number, overrides: Partial<BoardLeave> = {}): BoardLeave => ({
  id: LeaveId.parse(uuid(100 + n)),
  status: 'approved',
  start_date: DAY,
  end_date: DAY,
  effect: 'unavailable',
  type: null,
  layer: 'round',
  ...overrides,
})
const row = (n: number): BoardItem => ({
  kind: 'soldier',
  key: id(n),
  soldier: { id: id(n), first_name: String(n), last_name: '' } as Extract<BoardItem, { kind: 'soldier' }>['soldier'],
  rank: null,
  unit: { kind: 'none' },
  inScope: [true],
})
const group = (key: string, size: number): BoardItem => ({ kind: 'group', key, label: { kind: 'none' }, size })
const keys = (items: readonly BoardItem[]) => items.map((item) => (item.kind === 'group' ? `${item.key}:${String(item.size)}` : item.soldier.first_name))

const AWAY = awayOnDay(
  new Map([
    [id(1), [leave(1)]],
    [id(2), [leave(2, { start_date: '2026-11-12', end_date: '2026-11-13' })]],
    [id(3), [leave(3, { effect: 'available' })]],
    [id(4), [leave(4, { status: 'pending' })]],
  ]),
  DAY,
)

describe('who is present on the marked day (D-515)', () => {
  it('is away by an approved leave that takes the soldier away on that very day, and by nothing else', () => {
    expect([1, 2, 3, 4, 5].map((n) => AWAY.has(id(n)))).toEqual([true, false, false, false, false])
  })

  it('counts every listed soldier once, in one of the two', () => {
    const items = [group('a', 2), row(1), row(2), group('b', 3), row(1), row(3), row(4)]
    expect(countOnDay(items, AWAY)).toEqual({ present: 3, away: 1 })
  })

  it('keeps the rows asked for in their order, with the groups that still hold someone', () => {
    const items = [group('a', 1), row(1), group('b', 2), row(2), row(3), group('c', 2), row(1), row(4)]
    expect(keys(itemsOnDay(items, AWAY, 'present'))).toEqual(['b:2', '2', '3', 'c:1', '4'])
    expect(keys(itemsOnDay(items, AWAY, 'away'))).toEqual(['a:1', '1', 'c:1', '1'])
    expect(itemsOnDay(items, AWAY, undefined)).toBe(items)
    expect(itemsOnDay([group('a', 1), row(2)], AWAY, 'away')).toEqual([])
  })
})
