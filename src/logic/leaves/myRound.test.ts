import { AvailabilityEffect, CalendarDate, DeploymentId, LeaveBatchId, LeaveId, LeaveTypeId, OrganizationId, SoldierId, type Leave } from '@contracts'
import { describe, expect, it } from 'vitest'
import { calendarDays, markDay, mayMark, myRound, type RoundDay } from './myRound'

// Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const day = (text: string) => CalendarDate.parse(text)
const ME = SoldierId.parse(uuid(1))
const AT = '2026-11-01T10:00:00.000Z'

function leave(n: number, from: string, to: string, overrides: Partial<Leave> = {}): Leave {
  return {
    id: LeaveId.parse(uuid(n)),
    organization_id: OrganizationId.parse(uuid(900)),
    soldier_id: ME,
    leave_type_id: LeaveTypeId.parse(uuid(30)),
    batch_id: null,
    deployment_id: DeploymentId.parse(uuid(50)),
    start_date: day(from),
    end_date: day(to),
    status: 'approved',
    availability_effect_override: AvailabilityEffect.enum.unavailable,
    reason: null,
    reviewed_by: null,
    reviewed_at: null,
    asked_change: null,
    properties: {},
    created_at: AT,
    created_by: ME,
    updated_at: AT,
    version: 1,
    updated_by: ME,
    ...overrides,
  }
}

const ROUND = { batch_id: LeaveBatchId.parse(uuid(60)) }
const SERVED = [{ valid_from: day('2026-11-03'), valid_to: day('2026-12-10') }]
const TODAY = day('2026-11-11')
const LEAVES = [leave(10, '2026-11-08', '2026-11-10', ROUND), leave(11, '2026-11-14', '2026-11-15'), leave(12, '2026-11-18', '2026-11-19', { status: 'pending' })]
const round = myRound({ soldierId: ME, leaves: LEAVES, types: [], served: SERVED, today: TODAY })
const near = round.near.flat()
const at = (date: string): RoundDay | undefined => near.find((one) => one?.date === date) ?? undefined

describe('the round of a soldier as a calendar (D-533)', () => {
  it('shows two whole weeks from the one of today', () => {
    expect(near).toHaveLength(14)
    expect(near[0]?.date).toBe('2026-11-08')
    expect(near.at(-1)?.date).toBe('2026-11-21')
  })

  it('tells each day as the board does: present, at home by the round, away by a request, or a request that waits', () => {
    expect(at('2026-11-09')).toMatchObject({ kind: 'home', leave_id: LeaveId.parse(uuid(10)) })
    expect(at('2026-11-11')).toMatchObject({ kind: 'present', leave_id: null, starts: true, ends: false })
    expect(at('2026-11-13')).toMatchObject({ kind: 'present', starts: false, ends: true })
    expect(at('2026-11-14')).toMatchObject({ kind: 'away', starts: true, ends: false })
    // A run goes on into the next week, and is not cut at the end of a line.
    expect(at('2026-11-15')).toMatchObject({ kind: 'away', starts: false, ends: true })
    expect(at('2026-11-18')).toMatchObject({ kind: 'waiting', starts: true })
    expect(at('2026-11-21')).toMatchObject({ kind: 'present', ends: false })
  })

  it('holds every month of the round, and says which days are outside it', () => {
    expect(round.months.map((month) => month.first)).toEqual(['2026-11-01', '2026-12-01'])
    const days = round.months.flatMap((month) => month.weeks.flat())
    expect(days.find((one) => one?.date === '2026-11-02')?.kind).toBe('outside')
    expect(days.find((one) => one?.date === '2026-11-03')).toMatchObject({ kind: 'present', starts: true })
    expect(days.find((one) => one?.date === '2026-12-10')).toMatchObject({ kind: 'present', ends: true })
    expect(days.find((one) => one?.date === '2026-12-11')?.kind).toBe('outside')
  })

  it('opens on the first weeks of a round that has not begun', () => {
    const before = myRound({ soldierId: ME, leaves: LEAVES, types: [], served: SERVED, today: day('2026-10-01') })
    expect(before.near.flat()[0]?.date).toBe('2026-11-01')
  })

  it('may mark a day of presence from today on, and no other', () => {
    const may = (date: string) => {
      const one = at(date)
      return one !== undefined && mayMark(one, TODAY)
    }
    expect([may('2026-11-11'), may('2026-11-12'), may('2026-11-14'), may('2026-11-18'), may('2026-11-09')]).toEqual([true, true, false, false, false])
    expect(mayMark({ date: day('2026-11-10'), kind: 'present', leave_id: null, starts: true, ends: true }, TODAY)).toBe(false)
  })
})

describe('marking days for a request (D-533)', () => {
  const [a, b, c] = [day('2026-11-11'), day('2026-11-13'), day('2026-11-20')]
  it('takes the first day, then the last, whichever comes first', () => {
    expect(markDay(null, a)).toEqual({ start: a, end: a })
    expect(markDay({ start: a, end: a }, b)).toEqual({ start: a, end: b })
    expect(markDay({ start: b, end: b }, a)).toEqual({ start: a, end: b })
  })
  it('clears on a press of a marked day, and starts over on another once it holds a range', () => {
    expect(markDay({ start: a, end: a }, a)).toBeNull()
    expect(markDay({ start: a, end: b }, day('2026-11-12'))).toBeNull()
    expect(markDay({ start: a, end: b }, c)).toEqual({ start: c, end: c })
  })
})

describe('the days of a soldier’s calendar (D-538)', () => {
  const days = calendarDays(round)

  it('tells where they are, so a day asked for that waits is still a day of presence, in one run with its neighbors', () => {
    expect(days.get(day('2026-11-17'))).toMatchObject({ kind: 'present', starts: false, ends: false })
    expect(days.get(day('2026-11-18'))).toMatchObject({ kind: 'present', leave_id: null, starts: false, ends: false })
    expect(days.get(day('2026-11-20'))).toMatchObject({ kind: 'present', starts: false })
  })

  it('keeps what was approved apart, and tells nothing of a day out of the round', () => {
    expect(days.get(day('2026-11-14'))).toMatchObject({ kind: 'away', starts: true })
    expect(days.get(day('2026-11-16'))).toMatchObject({ kind: 'present', starts: true })
    expect(days.get(day('2026-11-02'))).toBeUndefined()
    expect(days.get(day('2026-11-03'))).toMatchObject({ kind: 'present', starts: true })
  })
})
