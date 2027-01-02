import { describe, expect, it } from 'vitest'
import { SoldierId, type Leave, type LeaveEvent } from '@contracts'
import { LEAVE_PERMISSIONS, askedChangeAfterEdit, changeStepOf, mayAskChange, planChangeAnswer, planChangeAsk, waitsForAnswer, type LeaveInChange } from './index'

// Test data only (iron rule 4).
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ACTOR = SoldierId.parse(uuid(1))
const OTHER = SoldierId.parse(uuid(2))
const REVIEWER = SoldierId.parse(uuid(3))
const NOW = '2026-11-04T10:00:00+02:00'
const TODAY = '2026-11-04'
const ASKED = { start_date: '2026-11-11', end_date: '2026-11-13' }

const approved = (overrides: Partial<LeaveInChange> = {}): LeaveInChange => ({
  status: 'approved',
  reviewed_by: REVIEWER,
  reviewed_at: '2026-11-01T09:00:00Z',
  soldier_id: ACTOR,
  start_date: '2026-11-10',
  end_date: '2026-11-12',
  asked_change: null,
  ...overrides,
})
const code = (plan: { readonly allowed: boolean }) => ('issues' in plan ? (plan.issues as { code: string }[])[0]?.code : null)

describe('asking for a change on an approved leave (D-557)', () => {
  it('is for the soldier whose leave it is, by the right to ask, until its last day passes', () => {
    expect(mayAskChange(approved(), ACTOR, TODAY)).toBe(true)
    expect(mayAskChange(approved({ start_date: '2026-11-01', end_date: TODAY }), ACTOR, TODAY)).toBe(true)
    expect(mayAskChange(approved({ start_date: '2026-11-01', end_date: '2026-11-03' }), ACTOR, TODAY)).toBe(false)
    expect(mayAskChange(approved(), OTHER, TODAY)).toBe(false)
    for (const status of ['pending', 'rejected', 'cancelled'] as const) expect(mayAskChange(approved({ status }), ACTOR, TODAY)).toBe(false)
  })

  it('leaves the leave approved on its own days, and keeps the days asked for beside them', () => {
    const plan = planChangeAsk(approved(), ASKED, ACTOR, TODAY)
    expect(plan).toEqual({
      allowed: true,
      permissions: [LEAVE_PERMISSIONS.create],
      next: { asked_change: ASKED },
      event: { event_type: 'updated', from_status: null, to_status: null },
      changes: { asked_change: { before: null, after: ASKED } },
    })
  })

  it('takes the later days when it is asked again', () => {
    const plan = planChangeAsk(approved({ asked_change: ASKED }), { start_date: '2026-11-20', end_date: '2026-11-21' }, ACTOR, TODAY)
    expect(plan.allowed && plan.changes).toEqual({ asked_change: { before: ASKED, after: { start_date: '2026-11-20', end_date: '2026-11-21' } } })
  })

  it('refuses the days the leave already has, the days already asked for, and a leave that takes no change', () => {
    expect(code(planChangeAsk(approved(), { start_date: '2026-11-10', end_date: '2026-11-12' }, ACTOR, TODAY))).toBe('no_changes')
    expect(code(planChangeAsk(approved({ asked_change: ASKED }), ASKED, ACTOR, TODAY))).toBe('no_changes')
    expect(code(planChangeAsk(approved({ status: 'pending' }), ASKED, ACTOR, TODAY))).toBe('invalid_transition')
    expect(code(planChangeAsk(approved(), ASKED, OTHER, TODAY))).toBe('invalid_transition')
  })
})

describe('answering a change that was asked for (D-557)', () => {
  const waiting = approved({ asked_change: ASKED })

  it('approved, the leave moves to the days asked for, with its approver as the reviewer', () => {
    expect(planChangeAnswer(waiting, 'approve', OTHER, NOW)).toEqual({
      allowed: true,
      permissions: [LEAVE_PERMISSIONS.approve],
      next: { asked_change: null, ...ASKED, reviewed_by: OTHER, reviewed_at: NOW },
      event: { event_type: 'rescheduled', from_status: null, to_status: null },
      changes: {
        asked_change: { before: ASKED, after: null },
        start_date: { before: '2026-11-10', after: '2026-11-11' },
        end_date: { before: '2026-11-12', after: '2026-11-13' },
      },
    })
  })

  it('declined, the first days stay as they were approved', () => {
    expect(planChangeAnswer(waiting, 'decline', OTHER, NOW)).toEqual({
      allowed: true,
      permissions: [LEAVE_PERMISSIONS.approve],
      next: { asked_change: null },
      event: { event_type: 'updated', from_status: null, to_status: null },
      changes: { asked_change: { before: ASKED, after: null } },
    })
  })

  it('is taken back by who asked, and by nobody else', () => {
    const plan = planChangeAnswer(waiting, 'withdraw', ACTOR, NOW)
    expect(plan.allowed && [plan.permissions, plan.next]).toEqual([[LEAVE_PERMISSIONS.create], { asked_change: null }])
    expect(code(planChangeAnswer(waiting, 'withdraw', OTHER, NOW))).toBe('invalid_transition')
  })

  it('has nothing to answer where nothing was asked', () => {
    for (const answer of ['approve', 'decline', 'withdraw'] as const) expect(code(planChangeAnswer(approved(), answer, ACTOR, NOW))).toBe('invalid_transition')
  })
})

describe('what a change asked for means elsewhere (D-557)', () => {
  it('waits for an answer as a request does', () => {
    expect(waitsForAnswer({ status: 'pending', asked_change: null })).toBe(true)
    expect(waitsForAnswer({ status: 'approved', asked_change: ASKED })).toBe(true)
    expect(waitsForAnswer({ status: 'approved', asked_change: null })).toBe(false)
    expect(waitsForAnswer({ status: 'rejected', asked_change: null })).toBe(false)
  })

  it('is over once the leave itself was moved or became something else, and not for a word of its reason', () => {
    expect(askedChangeAfterEdit({ asked_change: ASKED }, true)).toBeNull()
    expect(askedChangeAfterEdit({ asked_change: ASKED }, false)).toEqual(ASKED)
  })

  it('tells from an event what became of it', () => {
    const event = (actor_id: SoldierId, event_type: LeaveEvent['event_type'], changes: LeaveEvent['changes'], to_status: LeaveEvent['to_status'] = null) => ({ actor_id, event_type, changes, to_status })
    const day = (after: string) => ({ before: '2026-11-10', after })
    const over = { before: ASKED, after: null }
    const of = (one: ReturnType<typeof event>) => changeStepOf(one, ACTOR satisfies Leave['soldier_id'])
    expect(of(event(ACTOR, 'updated', { asked_change: { before: null, after: ASKED } }))).toBe('asked')
    expect(of(event(OTHER, 'rescheduled', { asked_change: over, start_date: day(ASKED.start_date), end_date: day(ASKED.end_date) }))).toBe('approved')
    // The same days, set by who may not approve: the leave waits again, and nobody approved it.
    expect(of(event(OTHER, 'rescheduled', { asked_change: over, start_date: day(ASKED.start_date), end_date: day(ASKED.end_date) }, 'pending'))).toBeNull()
    expect(of(event(OTHER, 'updated', { asked_change: over }))).toBe('declined')
    expect(of(event(ACTOR, 'updated', { asked_change: over }))).toBe('withdrawn')
    // Moved to days nobody asked for: the edit is the news.
    expect(of(event(OTHER, 'rescheduled', { asked_change: over, start_date: day('2026-11-09') }))).toBeNull()
    expect(of(event(OTHER, 'updated', { reason: { before: null, after: 'x' } }))).toBeNull()
  })
})
