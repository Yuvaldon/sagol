import { describe, expect, it } from 'vitest'
import {
  LeaveCommentId,
  LeaveEventId,
  LeaveId,
  OrganizationId,
  PushPayload,
  type LeaveComment,
  type LeaveEvent,
  type LeaveEventType,
  type LeaveStatus,
  type NotificationKind,
  type NotificationPace,
  type SoldierId,
} from '@contracts'
import { createPolicyContext, holdersOf, soldierTarget } from '../policy'
import { CLOCK, S, uuid, world } from '../testing'
import { addDays } from '../time'
import { heardKinds, isUnread, pushPayloadOf, pushRecipients, summaryDue, summaryRecipients, toldEvents, unreadCount, updatesFor, type PushAudience, type WaitingLeave } from '.'

const ORG_ID = OrganizationId.parse(uuid(900))
const L1 = LeaveId.parse(uuid(901))
const L2 = LeaveId.parse(uuid(902))
const L3 = LeaveId.parse(uuid(903))
const PENDING: LeaveStatus = 'pending'
const LEAVES = new Map<LeaveId, WaitingLeave>([
  [L1, { id: L1, soldier_id: S.f11, start_date: '2026-11-08', end_date: '2026-11-10', status: PENDING, asked_change: null }],
  [L2, { id: L2, soldier_id: S.f11, start_date: '2026-11-15', end_date: '2026-11-16', status: PENDING, asked_change: null }],
  [L3, { id: L3, soldier_id: S.f21, start_date: '2026-11-20', end_date: '2026-11-21', status: PENDING, asked_change: null }],
])

const NO_TURNS: ReadonlySet<LeaveId> = new Set()

let sequence = 0
function event(
  leaveId: LeaveId,
  actorId: SoldierId,
  type: LeaveEventType,
  createdAt = '2026-11-04T07:00:00Z',
  to: LeaveStatus | null = null,
): LeaveEvent {
  sequence += 1
  return {
    id: LeaveEventId.parse(uuid(1000 + sequence)),
    organization_id: ORG_ID,
    leave_id: leaveId,
    actor_id: actorId,
    event_type: type,
    from_status: null,
    to_status: to,
    changes: {},
    acknowledged_rule_ids: [],
    change_seq: sequence,
    created_at: createdAt,
  }
}
function comment(leaveId: LeaveId, authorId: SoldierId, overrides: Partial<LeaveComment> = {}): LeaveComment {
  sequence += 1
  return {
    id: LeaveCommentId.parse(uuid(2000 + sequence)),
    organization_id: ORG_ID,
    leave_id: leaveId,
    author_id: authorId,
    body: 'x',
    visibility: 'shared',
    created_at: '2026-11-04T07:30:00Z',
    edited_at: null,
    archived_at: null,
    ...overrides,
  }
}

const policy = createPolicyContext(world(), CLOCK)
const APPROVE = { resource: 'leaves', action: 'approve' } as const

function audience(overrides: Partial<PushAudience> = {}): PushAudience {
  return { policy, wants: () => true, paceOf: () => 'each', soonDays: 1, subscribed: new Set(policy.soldierIds), ...overrides }
}

describe('holdersOf', () => {
  it('answers who passes can() on the target, by unit scope and organization scope', () => {
    const approvers = holdersOf(policy, APPROVE, soldierTarget(S.f11))
    expect(approvers).toEqual(expect.arrayContaining([S.sc11, S.pc1, S.cc]))
    expect(approvers).not.toContain(S.pc2)
    expect(approvers).not.toContain(S.f11)
    expect(approvers).not.toContain(S.f12)
  })

  it('reaches a soldier-scope holder only for their own target', () => {
    expect(holdersOf(policy, APPROVE, soldierTarget(S.f21))).toContain(S.f21)
    expect(holdersOf(policy, APPROVE, soldierTarget(S.f11))).not.toContain(S.f21)
  })
})

// A change a soldier asks for on an approved leave of their own (D-557).
const ASKED = { start_date: '2026-11-09', end_date: '2026-11-11' }
const askedFor = { asked_change: { before: null, after: ASKED } }
const over = { asked_change: { before: ASKED, after: null } }
const movedTo = { ...over, start_date: { before: '2026-11-08', after: ASKED.start_date }, end_date: { before: '2026-11-10', after: ASKED.end_date } }

describe('a change that was asked for (D-557)', () => {
  const told = (...events: LeaveEvent[]) =>
    pushRecipients({ actorId: events[0]?.actor_id ?? S.f11, leaves: LEAVES, turns: NO_TURNS, events, comments: [] }, audience()).map(
      (one) => [one.soldier_id, one.kind, 'outcome' in one ? one.outcome : null] as const,
    )

  it('reaches who may approve it, and not its asker', () => {
    const recipients = told({ ...event(L1, S.f11, 'updated'), changes: askedFor })
    expect(recipients).toEqual(expect.arrayContaining([[S.sc11, 'awaiting_me', null]]))
    expect(recipients.map(([soldier]) => soldier)).not.toContain(S.f11)
  })

  it('tells its asker the answer', () => {
    expect(told({ ...event(L1, S.sc11, 'rescheduled'), changes: movedTo })).toEqual([[S.f11, 'my_request', 'change_approved']])
    expect(told({ ...event(L1, S.sc11, 'updated'), changes: over })).toEqual([[S.f11, 'my_request', 'change_declined']])
  })

  it('tells nobody that it was taken back', () => {
    expect(told({ ...event(L1, S.f11, 'updated'), changes: over })).toEqual([])
  })

  it('is news to its asker by its answer', () => {
    const events = [
      { ...event(L1, S.sc11, 'updated', '2026-11-04T07:00:00Z'), changes: over },
      { ...event(L1, S.sc11, 'rescheduled', '2026-11-04T08:00:00Z'), changes: movedTo },
    ]
    const updates = updatesFor(S.f11, { leaves: LEAVES.values(), events, comments: [] }, '2026-11-01T00:00:00Z')
    expect(updates.map((update) => update.kind)).toEqual(['change_approved', 'change_declined'])
  })
})

describe('updatesFor', () => {
  const since = '2026-10-05T08:00:00Z'
  const sources = (events: LeaveEvent[], comments: LeaveComment[] = []) => ({ leaves: LEAVES.values(), events, comments })

  it('keeps what others did on the soldier own leaves, every event type, newest first', () => {
    const types: LeaveEventType[] = ['created', 'updated', 'rescheduled', 'approved', 'rejected', 'cancelled', 'reopened']
    const events = types.map((type, index) => event(L1, S.sc11, type, `2026-11-0${index + 1}T08:00:00Z`))
    const updates = updatesFor(S.f11, sources(events), since)
    expect(updates.map((update) => update.kind)).toEqual([...types].reverse())
    expect(updates[0]).toMatchObject({ leave_id: L1, actor_id: S.sc11, created_at: '2026-11-07T08:00:00Z' })
  })

  it('leaves out the soldier own actions and other soldiers leaves', () => {
    const updates = updatesFor(S.f11, sources([event(L1, S.f11, 'created'), event(L3, S.pc2, 'approved')]), since)
    expect(updates).toEqual([])
  })

  it('keeps shared comments of others only: not internal, not archived, not own', () => {
    const comments = [
      comment(L1, S.sc11),
      comment(L1, S.sc11, { visibility: 'internal' }),
      comment(L1, S.sc11, { archived_at: '2026-11-04T07:40:00Z' }),
      comment(L1, S.f11),
      comment(L3, S.pc2),
    ]
    const updates = updatesFor(S.f11, sources([], comments), since)
    expect(updates).toEqual([expect.objectContaining({ kind: 'comment', id: comments[0]?.id, actor_id: S.sc11 })])
  })

  it('bounds the list by the window', () => {
    const events = [event(L1, S.sc11, 'approved', '2026-10-05T07:59:59Z'), event(L1, S.sc11, 'cancelled', since)]
    expect(updatesFor(S.f11, sources(events), since).map((update) => update.kind)).toEqual(['cancelled'])
  })

  it('counts unread by the seen time; NULL reads everything as unread', () => {
    const events = [event(L1, S.sc11, 'approved', '2026-11-01T08:00:00Z'), event(L1, S.sc11, 'cancelled', '2026-11-02T08:00:00Z')]
    const updates = updatesFor(S.f11, sources(events), since)
    expect(unreadCount(updates, null)).toBe(2)
    expect(unreadCount(updates, '2026-11-01T08:00:00Z')).toBe(1)
    expect(unreadCount(updates, '2026-11-02T08:00:00Z')).toBe(0)
    expect(isUnread({ created_at: '2026-11-02T08:00:00.001Z' }, '2026-11-02T10:00:00+02:00')).toBe(true)
  })
})

describe('an answer that can still be taken back (D-529)', () => {
  const at = (seconds: number) => `2026-11-04T08:00:${String(seconds).padStart(2, '0')}Z`
  const HOLD = 8_000
  const told = (events: LeaveEvent[], now: string) => {
    const { events: rest, waitsMs } = toldEvents(events, { now, holdMs: HOLD })
    return [rest.map((one) => one.event_type), waitsMs]
  }

  it('is no news until its seconds pass', () => {
    const events = [event(L1, S.sc11, 'created', at(0)), event(L1, S.sc11, 'rejected', at(10)), event(L2, S.sc11, 'approved', at(12))]
    expect(told(events, at(11))).toEqual([['created'], 7_000])
    expect(told(events, at(19))).toEqual([['created', 'rejected'], 1_000])
    expect(told(events, at(20))).toEqual([['created', 'rejected', 'approved'], null])
    // Whoever has waited already asks for no time.
    expect(toldEvents(events, { now: null, holdMs: HOLD }).events).toHaveLength(3)
  })

  it('is never news once taken back in time, and neither is the taking back', () => {
    const events = [event(L1, S.sc11, 'approved', at(10)), event(L1, S.sc11, 'reopened', at(15))]
    expect(told(events, at(16))).toEqual([[], null])
    expect(told(events, at(59))).toEqual([[], null])
  })

  it('is news when it is taken back late, by another, or on another leave', () => {
    const late = [event(L1, S.sc11, 'rejected', at(10)), event(L1, S.sc11, 'reopened', at(19))]
    expect(told(late, at(59))).toEqual([['rejected', 'reopened'], null])
    const other = [event(L1, S.sc11, 'rejected', at(10)), event(L1, S.pc2, 'reopened', at(12)), event(L2, S.sc11, 'reopened', at(12))]
    expect(told(other, at(59))).toEqual([['rejected', 'reopened', 'reopened'], null])
  })

  it('may be given again: only the last one stands', () => {
    const events = [event(L1, S.sc11, 'approved', at(10)), event(L1, S.sc11, 'reopened', at(12)), event(L1, S.sc11, 'rejected', at(14))]
    expect(told(events, at(59))).toEqual([['rejected'], null])
  })

  it('leaves every other step news at once', () => {
    const events = [event(L1, S.sc11, 'cancelled', at(10)), event(L1, S.sc11, 'rescheduled', at(10)), event(L1, S.sc11, 'created', at(10), 'approved')]
    expect(told(events, at(10))).toEqual([['cancelled', 'rescheduled', 'created'], null])
  })
})

describe('pushRecipients', () => {
  const effect = (actorId: SoldierId, events: LeaveEvent[], comments: LeaveComment[] = []) => ({
    actorId,
    leaves: LEAVES,
    turns: NO_TURNS,
    events,
    comments,
  })
  const approversOfF11 = holdersOf(policy, APPROVE, soldierTarget(S.f11)).filter((id) => id !== S.f11)

  it('a pending leave goes to every approver of its soldier, never the actor', () => {
    const recipients = pushRecipients(effect(S.sc11, [event(L1, S.sc11, 'created', undefined, 'pending')]), audience())
    expect(recipients.every((recipient) => recipient.kind === 'awaiting_me')).toBe(true)
    expect(recipients.map((recipient) => recipient.soldier_id).sort()).toEqual(
      approversOfF11.filter((id) => id !== S.sc11).sort(),
    )
    expect(recipients.map((recipient) => recipient.soldier_id)).toContain(S.pc1)
  })

  it('a pending leave never goes to its own soldier, even one who approves themselves', () => {
    const recipients = pushRecipients(effect(S.pc2, [event(L3, S.pc2, 'created', undefined, 'pending')]), audience())
    expect(recipients.map((recipient) => recipient.soldier_id)).not.toContain(S.f21)
  })

  it('a leave created approved for someone else goes to its soldier', () => {
    const recipients = pushRecipients(effect(S.pc1, [event(L1, S.pc1, 'created', undefined, 'approved')]), audience())
    expect(recipients).toEqual([{ soldier_id: S.f11, kind: 'my_request', outcome: 'created', leave_ids: [L1] }])
  })

  it.each([
    ['approved', 'approved'],
    ['rejected', 'rejected'],
    ['cancelled', 'cancelled'],
    ['reopened', 'reopened'],
    ['rescheduled', 'rescheduled'],
  ] as const)('a %s event goes to the leave soldier', (type, outcome) => {
    const recipients = pushRecipients(effect(S.pc1, [event(L1, S.pc1, type)]), audience())
    expect(recipients).toEqual([{ soldier_id: S.f11, kind: 'my_request', outcome, leave_ids: [L1] }])
  })

  it('a details-only update sends nothing', () => {
    expect(pushRecipients(effect(S.pc1, [event(L1, S.pc1, 'updated')]), audience())).toEqual([])
  })

  it('self-actions never notify', () => {
    expect(pushRecipients(effect(S.f11, [event(L1, S.f11, 'cancelled')]), audience())).toEqual([])
    expect(pushRecipients(effect(S.f11, [event(L1, S.f11, 'created', undefined, 'approved')]), audience())).toEqual([])
  })

  it('a new shared comment goes to the leave soldier; internal, edited or own comments do not', () => {
    const shared = comment(L1, S.pc1)
    expect(pushRecipients(effect(S.pc1, [], [shared]), audience())).toEqual([
      { soldier_id: S.f11, kind: 'my_request', outcome: 'comment', leave_ids: [L1] },
    ])
    const quiet = [
      comment(L1, S.pc1, { visibility: 'internal' }),
      comment(L1, S.pc1, { edited_at: '2026-11-04T07:45:00Z' }),
    ]
    expect(pushRecipients(effect(S.pc1, [], quiet), audience())).toEqual([])
    expect(pushRecipients(effect(S.f11, [], [comment(L1, S.f11)]), audience())).toEqual([])
  })

  it('leaves out a kind the recipient turned off, and a recipient without a subscription', () => {
    const created = [event(L1, S.sc11, 'created', undefined, 'pending')]
    const off = (soldierId: SoldierId, kind: NotificationKind) => !(soldierId === S.pc1 && kind === 'awaiting_me')
    expect(pushRecipients(effect(S.sc11, created), audience({ wants: off })).map((r) => r.soldier_id)).not.toContain(S.pc1)
    const onlyCc = audience({ subscribed: new Set([S.cc]) })
    expect(pushRecipients(effect(S.sc11, created), onlyCc).map((r) => r.soldier_id)).toEqual([S.cc])
    expect(pushRecipients(effect(S.pc1, [event(L1, S.pc1, 'approved')]), audience({ subscribed: new Set() }))).toEqual([])
  })

  it('collapses a batch into one push per recipient, describing the first leave', () => {
    const events = [event(L1, S.sc11, 'created', undefined, 'pending'), event(L2, S.sc11, 'created', undefined, 'pending')]
    const recipients = pushRecipients(effect(S.sc11, events), audience())
    const cc = recipients.filter((recipient) => recipient.soldier_id === S.cc)
    expect(cc).toEqual([{ soldier_id: S.cc, kind: 'awaiting_me', leave_ids: [L1, L2] }])
  })

  it('ignores events of other actors and leaves the command did not touch', () => {
    const stray = { ...event(L1, S.cc, 'approved') }
    const unknown = event(LeaveId.parse(uuid(999)), S.pc1, 'approved')
    expect(pushRecipients(effect(S.pc1, [stray, unknown]), audience())).toEqual([])
  })
})

describe('the kinds one hears of (D-589)', () => {
  const saved = { my_request: false, awaiting_me: true }

  it('are both, whatever was saved of one, where they are not chosen apart', () => {
    expect(heardKinds(saved, false)).toEqual({ my_request: true, awaiting_me: true })
  })

  it('are those that were chosen, where they are (D-358)', () => {
    expect(heardKinds(saved, true)).toEqual(saved)
  })
})

describe('the pace of what awaits an approver (D-571)', () => {
  const TODAY = policy.clock.today
  const TOMORROW = addDays(TODAY, 1)
  const LATER = addDays(TODAY, 2)
  const leaveOf = (id: LeaveId, start: string, overrides: Partial<WaitingLeave> = {}): WaitingLeave => ({
    id,
    soldier_id: S.f11,
    start_date: start,
    end_date: addDays(start, 2),
    status: 'pending',
    asked_change: null,
    ...overrides,
  })
  const toCc = (leaves: readonly WaitingLeave[], events: readonly LeaveEvent[], pace: NotificationPace) =>
    pushRecipients(
      { actorId: S.f11, leaves: new Map(leaves.map((leave) => [leave.id, leave])), turns: NO_TURNS, events, comments: [] },
      audience({ paceOf: () => pace }),
    ).filter((recipient) => recipient.soldier_id === S.cc)
  const created = (id: LeaveId) => event(id, S.f11, 'created', undefined, 'pending')

  it('tells at once of a leave that starts today or tomorrow, and keeps a later one for the summary', () => {
    expect(toCc([leaveOf(L1, TODAY)], [created(L1)], 'dynamic')).toHaveLength(1)
    expect(toCc([leaveOf(L1, TOMORROW)], [created(L1)], 'dynamic')).toHaveLength(1)
    expect(toCc([leaveOf(L1, LATER)], [created(L1)], 'dynamic')).toEqual([])
    expect(toCc([leaveOf(L1, LATER), leaveOf(L2, TODAY)], [created(L1), created(L2)], 'dynamic')).toEqual([
      { soldier_id: S.cc, kind: 'awaiting_me', leave_ids: [L2] },
    ])
  })

  it('tells of every one to who chose so', () => {
    expect(toCc([leaveOf(L1, LATER)], [created(L1)], 'each')).toHaveLength(1)
  })

  it('takes the nearer of the days there are and the days asked for', () => {
    const asked = (start: string) => ({ start_date: start, end_date: addDays(start, 1) })
    const step = [{ ...event(L1, S.f11, 'updated'), changes: askedFor }]
    expect(toCc([leaveOf(L1, LATER, { status: 'approved', asked_change: asked(TOMORROW) })], step, 'dynamic')).toHaveLength(1)
    expect(toCc([leaveOf(L1, LATER, { status: 'approved', asked_change: asked(LATER) })], step, 'dynamic')).toEqual([])
  })

  it('never holds back what a soldier hears of their own request', () => {
    const answered = pushRecipients(
      { actorId: S.cc, leaves: new Map([[L1, leaveOf(L1, LATER)]]), turns: NO_TURNS, events: [event(L1, S.cc, 'approved')], comments: [] },
      audience({ paceOf: () => 'dynamic' }),
    )
    expect(answered).toEqual([{ soldier_id: S.f11, kind: 'my_request', outcome: 'approved', leave_ids: [L1] }])
  })

  it('sums up what still waits, for who may answer it and chose the summary', () => {
    const waiting = [leaveOf(L2, LATER), leaveOf(L1, TODAY), leaveOf(L3, LATER, { soldier_id: S.cc })]
    const sums = summaryRecipients(waiting, audience({ paceOf: () => 'dynamic' }))
    // The nearest first, and nobody's own request.
    expect(sums.find((one) => one.soldier_id === S.cc)).toEqual({ soldier_id: S.cc, kind: 'awaiting_me', leave_ids: [L1, L2] })
    expect(sums.map((one) => one.soldier_id)).not.toContain(S.f11)
    expect(summaryRecipients(waiting, audience())).toEqual([])
    expect(summaryRecipients(waiting, audience({ paceOf: () => 'dynamic', wants: () => false }))).toEqual([])
    expect(summaryRecipients(waiting, audience({ paceOf: () => 'dynamic', subscribed: new Set() }))).toEqual([])
  })

  it('sums up nothing when nothing waits', () => {
    const answered = [leaveOf(L1, TODAY, { status: 'approved' }), leaveOf(L2, LATER, { status: 'rejected' })]
    expect(summaryRecipients(answered, audience({ paceOf: () => 'dynamic' }))).toEqual([])
    const changed = leaveOf(L1, LATER, { status: 'approved', asked_change: { start_date: LATER, end_date: LATER } })
    expect(summaryRecipients([changed], audience({ paceOf: () => 'dynamic' })).map((one) => one.soldier_id)).toContain(S.cc)
  })

  it('is due from its hour and for its window, in the time of the organization', () => {
    const at = (now: string) => summaryDue({ timezone: 'Asia/Jerusalem', now, hour: 20, windowHours: 2 })
    expect(at('2027-01-02T17:59:59Z')).toBeNull()
    expect(at('2027-01-02T18:00:00Z')).toBe('2027-01-02')
    expect(at('2027-01-02T19:59:00Z')).toBe('2027-01-02')
    expect(at('2027-01-02T20:00:00Z')).toBeNull()
    // Summer time.
    expect(at('2027-07-02T17:00:00Z')).toBe('2027-07-02')
  })
})

describe('a turn of a rotation (D-573)', () => {
  const told = (type: LeaveEventType, to: LeaveStatus | null = null) =>
    pushRecipients({ actorId: S.pc1, leaves: LEAVES, turns: new Set([L1]), events: [event(L1, S.pc1, type, undefined, to)], comments: [] }, audience())

  it('is no news when the rotation is put in, and is when its days move', () => {
    expect(told('created', 'approved')).toEqual([])
    expect(told('rescheduled')).toEqual([{ soldier_id: S.f11, kind: 'my_request', outcome: 'rescheduled', leave_ids: [L1] }])
  })
})

describe('pushPayloadOf', () => {
  const leave = LEAVES.get(L1)
  if (leave === undefined) throw new Error('fixture')

  it('carries the outcome for one own request and parses', () => {
    const payload = pushPayloadOf({ soldier_id: S.f11, kind: 'my_request', outcome: 'approved', leave_ids: [L1] }, leave, 'f11')
    expect(PushPayload.parse(payload)).toEqual({
      kind: 'my_request',
      outcome: 'approved',
      leave_id: L1,
      count: 1,
      start_date: '2026-11-08',
      end_date: '2026-11-10',
    })
  })

  it('tells an approver the days that were asked for, and whoever asked the days of their leave', () => {
    const changed = { ...leave, asked_change: { start_date: '2026-11-09', end_date: '2026-11-12' } } as typeof leave
    expect(pushPayloadOf({ soldier_id: S.cc, kind: 'awaiting_me', leave_ids: [L1] }, changed, 'דנה כהן')).toMatchObject({ start_date: '2026-11-09', end_date: '2026-11-12' })
    expect(pushPayloadOf({ soldier_id: S.f11, kind: 'my_request', outcome: 'approved', leave_ids: [L1] }, changed, 'f11')).toMatchObject({ start_date: '2026-11-08' })
  })

  it('carries the name and the count for an approver, nothing else', () => {
    const payload = pushPayloadOf({ soldier_id: S.cc, kind: 'awaiting_me', leave_ids: [L1, L2] }, leave, 'דנה כהן')
    expect(PushPayload.parse(payload)).toEqual({ ...payload })
    expect(Object.keys(payload).sort()).toEqual(['count', 'end_date', 'kind', 'leave_id', 'soldier_name', 'start_date'])
    expect(payload).toMatchObject({ count: 2, soldier_name: 'דנה כהן' })
    expect(PushPayload.safeParse({ ...payload, reason: 'x' }).success).toBe(false)
  })
})
