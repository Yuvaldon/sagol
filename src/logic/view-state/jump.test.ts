import { LeaveId, SoldierId, type CalendarDate } from '@contracts'
import { describe, expect, it } from 'vitest'
import { jumpChange, jumpLead, leftJump } from './jump'
import type { WorkspaceSearch } from './search'

// Sample rows, test data only.
const LEAVE = LeaveId.parse('00000000-0000-4000-8000-000000000001')
const SOLDIER = SoldierId.parse('00000000-0000-4000-8000-000000000002')
const OTHER = SoldierId.parse('00000000-0000-4000-8000-000000000003')
const TODAY: CalendarDate = '2027-01-02'
const leave = (start_date: CalendarDate, end_date: CalendarDate, asked_change: { start_date: CalendarDate; end_date: CalendarDate } | null = null) => ({ id: LEAVE, soldier_id: SOLDIER, start_date, end_date, asked_change })
const LIST: WorkspaceSearch = { tab: 'manage', page: 'requests', view: 'timeline', presence: 'away', person: OTHER, mark: { soldier_id: OTHER }, day: '2027-03-01' }

describe('the board on one request (D-587)', () => {
  it('opens on everyone, on the day and the soldier of the request, and keeps what was set on the board beside it', () => {
    expect(jumpChange(LIST, leave('2027-01-10', '2027-01-12'), TODAY, null)).toMatchObject({
      tab: undefined,
      page: undefined,
      view: 'timeline',
      day: '2027-01-10',
      presence: undefined,
      person: undefined,
      mark: { soldier_id: SOLDIER },
      jump: { leave_id: LEAVE, soldier_id: SOLDIER, start_date: '2027-01-10', end_date: '2027-01-12', aside: { presence: 'away', person: OTHER, mark: { soldier_id: OTHER } } },
    })
  })

  it('opens in the view the phone last saw the board in, where the address names none', () => {
    expect(jumpChange({ page: 'requests' }, leave('2027-01-10', '2027-01-12'), TODAY, 'list').view).toBe('list')
    expect(jumpChange({ page: 'requests', view: 'calendar' }, leave('2027-01-10', '2027-01-12'), TODAY, 'list').view).toBe('calendar')
  })

  it('gives back what was set aside, and only that, once it is left', () => {
    const on: WorkspaceSearch = { ...LIST, ...jumpChange(LIST, leave('2027-01-10', '2027-01-12'), TODAY, null), filter: undefined }
    expect({ ...on, ...leftJump(on) }).toMatchObject({ jump: undefined, presence: 'away', person: OTHER, mark: { soldier_id: OTHER }, day: '2027-01-10' })
    expect(leftJump(LIST)).toEqual({})
  })
})

describe('the first day in sight of a timeline on a request (D-587)', () => {
  const lead = (of: ReturnType<typeof leave>, count: number) => {
    const { jump } = jumpChange({}, of, TODAY, null)
    return jump === undefined ? null : jumpLead(jump, count)
  }

  it('puts the request in the middle', () => {
    expect(lead(leave('2027-01-10', '2027-01-12'), 14)).toBe('2027-01-05')
    expect(lead(leave('2027-01-10', '2027-01-10'), 7)).toBe('2027-01-07')
  })

  it('starts from the first day of one that is longer than what is in sight', () => {
    expect(lead(leave('2027-01-10', '2027-01-30'), 14)).toBe('2027-01-10')
  })

  it('has the days that stand and the days asked for together, or the asked ones where both have no room', () => {
    expect(lead(leave('2027-01-10', '2027-01-12', { start_date: '2027-01-14', end_date: '2027-01-15' }), 14)).toBe('2027-01-06')
    expect(lead(leave('2027-01-10', '2027-01-12', { start_date: '2027-02-10', end_date: '2027-02-11' }), 14)).toBe('2027-02-04')
  })
})
