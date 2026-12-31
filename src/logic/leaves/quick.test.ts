import { LeaveTypeGroupId, LeaveTypeId, type LeaveType, type LeaveTypeGroup } from '@contracts'
import { describe, expect, it } from 'vitest'
import { askedDay, quickTypes, spanFrom, steppedSpan } from './quick'

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const TURNS = LeaveTypeGroupId.parse(uuid(1))
const OUT = LeaveTypeGroupId.parse(uuid(2))
const GROUPS = [
  { id: TURNS, is_rotation_leave: true, archived_at: null, sort_order: 0 },
  { id: OUT, is_rotation_leave: false, archived_at: null, sort_order: 1 },
] as unknown as LeaveTypeGroup[]
const type = (n: number, more: Partial<LeaveType>) =>
  ({ id: LeaveTypeId.parse(uuid(10 + n)), group_id: OUT, archived_at: null, availability_effect: 'unavailable', requires_reason: false, sort_order: n, name: String(n), ...more }) as LeaveType

describe('a request written on the calendar (D-536)', () => {
  it('offers what takes a soldier away and is asked for: no turn, no duty at the base, nothing archived', () => {
    const types = [type(4, {}), type(1, { group_id: TURNS }), type(2, { availability_effect: 'available' }), type(3, { archived_at: '2027-01-01T10:00:00.000Z' }), type(0, {})]
    expect(quickTypes(GROUPS, types).map((one) => one.name)).toEqual(['0', '4'])
  })

  it('starts as one day, and grows and shrinks from its end', () => {
    const one = spanFrom('2027-01-30')
    expect(one).toEqual({ start: '2027-01-30', end: '2027-01-30' })
    const three = steppedSpan(steppedSpan(one, 1), 1)
    expect(three).toEqual({ start: '2027-01-30', end: '2027-02-01' })
    expect(steppedSpan(three, -1)).toEqual({ start: '2027-01-30', end: '2027-01-31' })
  })

  it('never ends before it starts', () => {
    expect(steppedSpan(spanFrom('2027-01-30'), -1)).toEqual(spanFrom('2027-01-30'))
  })
})

describe('the day a request is written for (D-536)', () => {
  it('is the chosen one, and today when none is or it has passed', () => {
    expect(askedDay('2026-11-20', '2026-11-11')).toBe('2026-11-20')
    expect(askedDay(null, '2026-11-11')).toBe('2026-11-11')
    expect(askedDay('2026-11-10', '2026-11-11')).toBe('2026-11-11')
  })
})
