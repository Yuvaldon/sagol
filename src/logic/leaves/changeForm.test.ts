import { LeaveBatchId, LeaveTypeGroupId, LeaveTypeId, SoldierId, type Leave, type LeaveType, type LeaveTypeGroup } from '@contracts'
import { describe, expect, it } from 'vitest'
import { changeForm } from './changeForm'

// Test data only (iron rule 4).

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const GROUP = LeaveTypeGroupId.parse(uuid(1))
const GROUPS = [{ id: GROUP, name: 'יציאות', is_rotation_leave: false, sort_order: 0, archived_at: null }] as unknown as readonly LeaveTypeGroup[]
const type = (n: number, more: Partial<LeaveType> = {}) =>
  ({ id: LeaveTypeId.parse(uuid(n)), name: `סוג ${String(n)}`, group_id: GROUP, availability_effect: 'unavailable', requires_reason: false, sort_order: n, archived_at: null, ...more }) as unknown as LeaveType
const SICK = type(10)
const KEPT = type(11, { archived_at: '2026-11-01T00:00:00.000Z' })
const leave = (more: Partial<Leave> = {}) =>
  ({ id: uuid(20), soldier_id: SoldierId.parse(uuid(30)), leave_type_id: SICK.id, start_date: '2026-11-18', end_date: '2026-11-21', reason: 'תור', batch_id: null, asked_change: null, ...more }) as unknown as Leave
const context = { groups: GROUPS, types: [SICK, KEPT], today: '2026-11-11' }

describe('the form on a leave that is changed (D-544, D-557)', () => {
  it('opens with what the leave holds, and offers the types of a request', () => {
    const form = changeForm(leave(), { ...context, asks: false })
    expect(form).toMatchObject({ onlyDays: false, round: false, earliest: '2026-11-11', values: { start: '2026-11-18', end: '2026-11-21', reason: 'תור' } })
    expect(form.types.map(({ id }) => id)).toEqual([SICK.id])
  })

  it('offers its own type too, where nobody may ask for it any more', () => {
    expect(changeForm(leave({ leave_type_id: KEPT.id }), { ...context, asks: false }).types.map(({ id }) => id)).toEqual([KEPT.id, SICK.id])
  })

  it('asks for days alone: of a turn of the round, and for a change that is asked for, from the days asked before', () => {
    expect(changeForm(leave({ batch_id: LeaveBatchId.parse(uuid(40)) }), { ...context, asks: false })).toMatchObject({ onlyDays: true, round: true, types: [] })
    const asked = { start_date: '2026-11-19', end_date: '2026-11-22' } as unknown as Leave['asked_change']
    expect(changeForm(leave({ asked_change: asked }), { ...context, asks: true })).toMatchObject({ onlyDays: true, round: false, types: [], values: { start: '2026-11-19', end: '2026-11-22' } })
  })

  it('keeps the first day of a leave that has begun in reach', () => {
    expect(changeForm(leave({ start_date: '2026-11-09' }), { ...context, asks: false }).earliest).toBe('2026-11-09')
  })
})
