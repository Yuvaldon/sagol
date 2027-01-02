import { DeploymentId, LeaveId, LeaveTypeId, OrganizationId, SoldierId, type Leave } from '@contracts'
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useAnswersGiven, withAsked } from './given'

// An answer stays in its row's place while it can be taken back (D-529). Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const AT = '2026-11-08T10:00:00.000Z'
const COMMANDER = SoldierId.parse(uuid(1))
const leaveOf = (n: number, patch: Partial<Leave> = {}): Leave => ({
  id: LeaveId.parse(uuid(n)),
  organization_id: OrganizationId.parse(uuid(900)),
  soldier_id: SoldierId.parse(uuid(100 + n)),
  leave_type_id: LeaveTypeId.parse(uuid(30)),
  batch_id: null,
  deployment_id: DeploymentId.parse(uuid(70)),
  start_date: '2026-11-09',
  end_date: '2026-11-10',
  status: 'pending',
  availability_effect_override: null,
  reason: null,
  reviewed_by: null,
  reviewed_at: null,
  asked_change: null,
  properties: {},
  created_at: AT,
  created_by: COMMANDER,
  updated_at: AT,
  updated_by: COMMANDER,
  version: 1,
  ...patch,
})
const [first, second] = [leaveOf(10), leaveOf(11, { start_date: '2026-11-20', end_date: '2026-11-21' })]

describe('what a list shows while an answer can be taken back', () => {
  const given = new Map([[first.id, { leave: first, step: 'reject' as const, now: null, held: false }]])

  it('is the request as it was asked, whether the list still holds it or not', () => {
    expect(withAsked([{ ...first, status: 'approved', version: 2 }, second], given, null)).toEqual([first, second])
    expect(withAsked([second], given, null)).toEqual([second, first])
  })

  it('is only what the list would hold: a request outside its days is not brought in', () => {
    expect(withAsked([], given, { from: '2026-11-10', to: '2026-11-30' })).toEqual([first])
    expect(withAsked([], given, { from: '2026-11-11', to: '2026-11-30' })).toEqual([])
  })

  it('is the same list when nothing was answered', () => {
    const leaves = [first, second]
    expect(withAsked(leaves, new Map(), null)).toBe(leaves)
  })
})

describe('the answers given', () => {
  it('are kept from the press until their time is up, and can be taken back once they are stored', () => {
    const { result } = renderHook(() => useAnswersGiven())
    act(() => {
      result.current.give(first, 'approve')
    })
    expect(result.current.given.get(first.id)).toMatchObject({ step: 'approve', now: null })
    const stored = { ...first, status: 'approved' as const, version: 2 }
    act(() => {
      result.current.stand(stored)
      result.current.give(second, 'reject')
    })
    expect(result.current.given.get(first.id)?.now).toEqual(stored)
    expect(result.current.given.size).toBe(2)
    act(() => {
      result.current.hold(first.id, true)
    })
    expect(result.current.given.get(first.id)?.held).toBe(true)
    act(() => {
      result.current.settle(first.id)
    })
    expect([...result.current.given.keys()]).toEqual([second.id])
  })
})
