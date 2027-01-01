import { Leave, LeaveId, LeaveTypeId, SoldierId, type LeaveStatus } from '@contracts'
import { describe, expect, it } from 'vitest'
import { declinedOf } from './declined'

// Sample leaves, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const TYPE = LeaveTypeId.parse(uuid(900))
const OTHER = LeaveTypeId.parse(uuid(901))

const leave = (n: number, status: LeaveStatus, type = TYPE) =>
  ({ id: LeaveId.parse(uuid(n)), soldier_id: SoldierId.parse(uuid(1)), leave_type_id: type, status, start_date: '2026-11-05', end_date: '2026-11-06', batch_id: null, availability_override: null, properties: {} }) as unknown as Leave

const ids = (held: ReturnType<typeof declinedOf>) => held.stored.map((one) => Number(one.id.slice(-3)))
const NOBODY = () => false

describe('the declined requests a list tells of (D-537)', () => {
  it('keeps what was declined, and not what waits, was approved or was taken back', () => {
    const held = declinedOf([leave(11, 'pending'), leave(12, 'approved'), leave(13, 'rejected'), leave(14, 'cancelled')], [], {}, new Map(), NOBODY)
    expect(ids(held)).toEqual([13])
    expect(held.of.get(SoldierId.parse(uuid(1)))?.map((one) => one.status)).toEqual(['rejected'])
  })

  it('leaves out one whose answer can still be taken back, which stands where it waited', () => {
    expect(ids(declinedOf([leave(13, 'rejected'), leave(15, 'rejected')], [], {}, new Map(), (id) => id === uuid(13)))).toEqual([15])
  })

  it('meets the conditions the board is asked for', () => {
    const both = [leave(13, 'rejected'), leave(15, 'rejected', OTHER)]
    expect(ids(declinedOf(both, [], { type_ids: [OTHER] }, new Map(), NOBODY))).toEqual([15])
    expect(ids(declinedOf(both, [], { statuses: ['approved'] }, new Map(), NOBODY))).toEqual([])
  })
})
