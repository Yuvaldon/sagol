import { LeaveBatchId, LeaveId, LeaveTypeGroupId, LeaveTypeId, OrganizationId, SoldierId, type Leave, type LeaveType, type LeaveTypeGroup } from '@contracts'
import { describe, expect, it } from 'vitest'
import { calendarEvents, eventLanes, eventsOnDay } from './calendarEvents'

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const AT = '2027-01-01T10:00:00.000Z'
const ORGANIZATION = OrganizationId.parse(uuid(900))
const YAEL = SoldierId.parse(uuid(1))
const ORI = SoldierId.parse(uuid(2))
const TURNS = LeaveTypeGroupId.parse(uuid(30))
const TURN = LeaveTypeId.parse(uuid(40))
const TRIP = LeaveTypeId.parse(uuid(41))
const GROUPS = [{ id: TURNS, is_rotation_leave: true, archived_at: null }] as unknown as LeaveTypeGroup[]
const TYPES = [
  { id: TURN, group_id: TURNS, name: 'turn' },
  { id: TRIP, group_id: null, name: 'trip' },
] as unknown as LeaveType[]

function leave(n: number, start: string, end: string, more: Partial<Leave> = {}): Leave {
  return {
    id: LeaveId.parse(uuid(100 + n)),
    organization_id: ORGANIZATION,
    deployment_id: null,
    soldier_id: YAEL,
    leave_type_id: TRIP,
    batch_id: null,
    start_date: start,
    end_date: end,
    status: 'approved',
    availability_effect_override: null,
    reason: null,
    properties: {},
    reviewed_at: null,
    asked_change: null,
    reviewed_by: null,
    created_at: AT,
    created_by: YAEL,
    updated_at: AT,
    updated_by: YAEL,
    version: 1,
    ...more,
  } as Leave
}

const WEEK = ['2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08', '2027-01-09'] as const
const turn = (n: number, start: string, end: string, more: Partial<Leave> = {}) => leave(n, start, end, { leave_type_id: TURN, batch_id: LeaveBatchId.parse(uuid(60)), ...more })
const ids = (events: readonly { readonly leave: Leave }[]) => events.map((event) => Number(event.leave.id.slice(-3)) - 100)

describe('the events of a calendar (D-536)', () => {
  it('drops what was cancelled, and tells a request from a turn at home', () => {
    const events = calendarEvents([leave(1, '2027-01-04', '2027-01-05'), leave(2, '2027-01-04', '2027-01-05', { status: 'cancelled' }), turn(3, '2027-01-08', '2027-01-12')], TYPES, GROUPS)
    expect(ids(events)).toEqual([1, 3])
    expect(events.map((event) => event.request)).toEqual([true, false])
  })

  it('takes a turn that waits for an answer, or was refused one, as a request', () => {
    const events = calendarEvents([turn(1, '2027-01-04', '2027-01-05', { status: 'pending' }), turn(2, '2027-01-06', '2027-01-06', { status: 'rejected' })], TYPES, GROUPS)
    expect(events.map((event) => event.request)).toEqual([true, true])
  })

  it('lists a day by what is asked of its reader: waiting, approved, declined, and a turn last', () => {
    const events = calendarEvents(
      [turn(1, '2027-01-04', '2027-01-08'), leave(2, '2027-01-05', '2027-01-05', { status: 'rejected' }), leave(3, '2027-01-04', '2027-01-05'), leave(4, '2027-01-05', '2027-01-06', { status: 'pending', soldier_id: ORI })],
      TYPES,
      GROUPS,
    )
    expect(ids(eventsOnDay(events, '2027-01-05'))).toEqual([4, 3, 2, 1])
    expect(ids(eventsOnDay(events, '2027-01-08'))).toEqual([1])
    expect(eventsOnDay(events, '2027-01-09')).toEqual([])
  })
})

describe('the lanes of a week (D-536)', () => {
  it('gives each request a line of its own on the days it covers, and a turn none', () => {
    const events = calendarEvents([leave(1, '2027-01-01', '2027-01-04'), leave(2, '2027-01-04', '2027-01-20'), leave(3, '2027-01-05', '2027-01-05'), turn(4, '2027-01-06', '2027-01-08')], TYPES, GROUPS)
    const lanes = eventLanes(events, WEEK)
    expect(lanes.map(({ event, first, last, lane, before, after }) => [ids([event])[0], first, last, lane, before, after])).toEqual([
      [1, 0, 1, 0, true, false],
      [2, 1, 6, 1, false, true],
      [3, 2, 2, 0, false, false],
    ])
  })

  it('leaves a declined request out where asked', () => {
    const events = calendarEvents([leave(1, '2027-01-04', '2027-01-04', { status: 'rejected' })], TYPES, GROUPS)
    expect(eventLanes(events, WEEK)).toHaveLength(1)
    expect(eventLanes(events, WEEK, { declined: false })).toHaveLength(0)
  })
})
