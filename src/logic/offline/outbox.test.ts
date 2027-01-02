import { OUTBOX } from '@config'
import { LeaveId, SoldierId, type AppError, type Leave, type Result } from '@contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TEST_NOW } from '../testing/ports'
import { shownLeaves, waits, withWaiting } from './act'
import { createOutbox, type OutboxDependencies } from './outbox'
import { EVERY_LEAVE } from './reads'

// Test data only (iron rule 4). The server here is a small one that keeps leaves by the versions, as the gateway does.

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ME = SoldierId.parse(uuid(1))
const OTHER = SoldierId.parse(uuid(2))
const USER = 'user-1'

const leave = (n: number, more: Partial<Leave> = {}): Leave =>
  ({
    id: LeaveId.parse(uuid(100 + n)),
    organization_id: uuid(3),
    deployment_id: uuid(4),
    soldier_id: OTHER,
    leave_type_id: uuid(5),
    batch_id: null,
    start_date: '2026-11-12',
    end_date: '2026-11-13',
    status: 'pending',
    availability_effect_override: null,
    reason: null,
    properties: {},
    reviewed_by: null,
    reviewed_at: null,
    asked_change: null,
    created_at: TEST_NOW,
    created_by: OTHER,
    updated_at: TEST_NOW,
    updated_by: OTHER,
    version: 1,
    ...more,
  }) as Leave

const asked = (n: number) => ({
  leaves: [{ id: leave(n).id, soldier_id: ME, deployment_id: leave(n).deployment_id, leave_type_id: leave(n).leave_type_id, start_date: '2026-11-12', end_date: '2026-11-13', availability_effect_override: null, reason: null, properties: {} }],
  as_approved: false,
  acknowledged_rule_ids: [],
})
const step = (of: Leave, transition: 'approve' | 'reject' | 'reopen' | 'cancel') => ({ id: of.id, expected_version: of.version, transition, acknowledged_rule_ids: [], comment: null })

const failed = (error: AppError): Result<never> => ({ ok: false, error })
const UNAVAILABLE = failed({ code: 'unavailable' })

interface World {
  connected?: boolean
  kept?: unknown[]
  stored?: Leave[]
  viewing?: boolean
}

function world({ connected = true, kept = [], stored = [], viewing = false }: World = {}) {
  const rows = new Map(stored.map((row) => [row.id, row]))
  const state = { connected, answers: true, reaches: true, late: 0, viewing, user: USER as string | null, known: true }
  const identities = new Set<() => void>()
  const calls: string[] = []
  const listeners = new Set<() => void>()
  const carried = async <T>(name: string, work: () => Result<T>): Promise<Result<T>> => {
    calls.push(name)
    if (state.late > 0) await new Promise((done) => setTimeout(done, state.late))
    if (!state.connected || !state.reaches) return UNAVAILABLE
    if (!state.known) return failed({ code: 'unauthenticated' })
    const result = work()
    return state.answers ? result : UNAVAILABLE
  }
  const commands = {
    createForSoldiers: (input: ReturnType<typeof asked>) =>
      carried(`request ${input.leaves.map(({ id }) => id.slice(-3)).join()}`, () => {
        if (input.leaves.some(({ id }) => rows.has(id))) return failed({ code: 'validation_failed', issues: [{ path: ['id'], code: 'already_exists' }] })
        const made = input.leaves.map((one) => leave(0, { ...one, status: input.as_approved ? 'approved' : 'pending' }))
        for (const one of made) rows.set(one.id, one)
        return { ok: true, value: made }
      }),
    transition: (input: ReturnType<typeof step>) =>
      carried(`${input.transition} ${input.id.slice(-3)}`, () => {
        const held = rows.get(input.id)
        if (held === undefined) return failed({ code: 'not_found' })
        if (held.version !== input.expected_version) return failed({ code: 'stale_version' })
        const status = ({ approve: 'approved', reject: 'rejected', reopen: 'pending', cancel: 'cancelled' } as const)[input.transition]
        const next = { ...held, status, version: held.version + 1, reviewed_by: ME }
        rows.set(held.id, next)
        return { ok: true, value: next }
      }),
  }
  const get = (id: LeaveId) =>
    carried(`get ${id.slice(-3)}`, () => {
      const held = rows.get(id)
      return held === undefined ? failed({ code: 'not_found' }) : { ok: true, value: held }
    })
  const device = new Map<string, unknown>(kept.map((one, index) => [(one as { id?: string }).id ?? String(index), one]))
  const onSettled = vi.fn()
  const onUndone = vi.fn()
  const outbox = createOutbox({
    ports: {
      data: { commands: { leaves: commands }, repositories: { leaves: { get } } },
      auth: {
        current: () => (state.user === null ? null : { auth_user_id: state.user }),
        subscribe: (listener: () => void) => {
          identities.add(listener)
          return () => identities.delete(listener)
        },
      },
      time: { now: () => TEST_NOW },
      viewAs: { current: () => (state.viewing ? OTHER : null) },
      connection: {
        current: () => state.connected,
        heardAt: () => null,
        serverDown: () => false,
        subscribe: (listener: () => void) => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
      },
      outbox: {
        kept,
        read: () => Promise.resolve([...device.values()]),
        keep: (id: string, act: unknown) => Promise.resolve(void device.set(id, structuredClone(act))),
        drop: (id: string) => Promise.resolve(void device.delete(id)),
        forget: () => Promise.resolve(device.clear()),
      },
    } as unknown as OutboxDependencies['ports'],
    actor: () => ({ soldier_id: ME, organization_id: leave(0).organization_id }),
    onSettled,
    onUndone,
  })
  const signIn = (user: string | null) => {
    state.user = user
    for (const listener of identities) listener()
  }
  return { outbox, state, calls, rows, device, onSettled, onUndone, signIn }
}

describe('acts with a connection (D-579)', () => {
  it('are the server\'s: its answer and its refusal come back as they are, and nothing is kept', async () => {
    const { outbox, device } = world({ stored: [leave(1)] })
    expect(await outbox.request(asked(2) as never)).toMatchObject({ ok: true })
    expect(await outbox.step(leave(1), step(leave(1), 'approve') as never)).toMatchObject({ ok: true, value: { status: 'approved', version: 2 } })
    expect(await outbox.step(leave(1), step(leave(1), 'reject') as never)).toEqual(failed({ code: 'stale_version' }))
    expect(outbox.acts()).toEqual([])
    expect(device.size).toBe(0)
  })

  it('a server that is there and does not work refuses as before', async () => {
    const made = world({ stored: [leave(1)] })
    made.state.reaches = false
    expect(await made.outbox.step(leave(1), step(leave(1), 'approve') as never)).toEqual(UNAVAILABLE)
    expect(made.outbox.acts()).toEqual([])
  })
})

describe('acts without one (D-579)', () => {
  it('stand at once, are kept, and go in their order when it is back', async () => {
    const { outbox, state, calls, rows, device, onSettled } = world({ connected: false, stored: [leave(1)] })
    expect(await outbox.request(asked(2) as never)).toMatchObject({ ok: true, value: [{ id: leave(2).id, status: 'pending' }] })
    expect(await outbox.step(leave(1), step(leave(1), 'approve') as never)).toMatchObject({ ok: true, value: { status: 'approved', version: 2, reviewed_by: ME } })
    expect(calls).toEqual([])
    expect(device.size).toBe(2)
    expect(shownLeaves(outbox.acts()).get(leave(1).id)?.status).toBe('approved')

    state.connected = true
    await outbox.flush()
    expect(calls).toEqual(['request 102', 'approve 101'])
    expect(rows.get(leave(1).id)?.status).toBe('approved')
    expect(outbox.acts()).toEqual([])
    expect(device.size).toBe(0)
    expect(onSettled).toHaveBeenCalledTimes(1)
  })

  it('a refusal is kept until it was read, the leave shows as the server has it, and the next act still goes', async () => {
    const { outbox, state, rows } = world({ connected: false, stored: [leave(1, { version: 5, status: 'rejected' }), leave(2)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    await outbox.step(leave(2), step(leave(2), 'approve') as never)
    state.connected = true
    await outbox.flush()
    const [refused, ...rest] = outbox.acts()
    expect(refused?.refused).toEqual({ code: 'stale_version' })
    expect(rest).toEqual([])
    expect(shownLeaves(outbox.acts()).size).toBe(0)
    expect(rows.get(leave(2).id)?.status).toBe('approved')
    outbox.dismiss(refused?.id ?? '')
    expect(outbox.acts()).toEqual([])
  })

  it('an answer that was lost on its way back is no refusal: what landed is not told as one', async () => {
    const { outbox, state, rows } = world({ connected: false, stored: [leave(1)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    await outbox.request(asked(2) as never)
    state.connected = true
    state.answers = false
    await outbox.flush()
    expect(outbox.acts().filter(waits)).toHaveLength(2)
    expect(rows.get(leave(1).id)?.status).toBe('approved')
    state.answers = true
    await outbox.flush()
    expect(outbox.acts()).toEqual([])
  })

  it('taking back an answer that was not sent forgets it, with the leave as it was asked', async () => {
    const { outbox, state, calls, onUndone } = world({ connected: false, stored: [leave(1)] })
    const given = await outbox.step(leave(1), step(leave(1), 'reject') as never)
    if (!given.ok) throw new Error('refused')
    expect(await outbox.step(given.value, step(given.value, 'reopen') as never)).toEqual({ ok: true, value: leave(1) })
    expect(onUndone).toHaveBeenCalledWith(leave(1).id, leave(1))
    state.connected = true
    await outbox.flush()
    expect(calls).toEqual([])
  })

  it('a request that was not sent and is cancelled was never asked', async () => {
    const { outbox, onUndone } = world({ connected: false })
    const made = await outbox.request(asked(2) as never)
    const [shown] = made.ok ? made.value : []
    if (shown === undefined) throw new Error('refused')
    expect(await outbox.step(shown, step(shown, 'cancel') as never)).toMatchObject({ ok: true, value: { status: 'cancelled' } })
    expect(onUndone).toHaveBeenCalledWith(shown.id, null)
    expect(outbox.acts()).toEqual([])
  })

  it('what needs the server at once says that there is none, and nothing of it is kept', async () => {
    const approved = leave(1, { status: 'approved' })
    const { outbox } = world({ connected: false, stored: [approved] })
    expect(await outbox.step(approved, step(approved, 'cancel') as never)).toEqual(UNAVAILABLE)
    expect(outbox.acts()).toEqual([])
  })

  it('nothing waits for an administrator who looks as another soldier', async () => {
    const { outbox } = world({ connected: false, stored: [leave(1)], viewing: true })
    expect(await outbox.step(leave(1), step(leave(1), 'approve') as never)).toEqual(UNAVAILABLE)
    expect(outbox.acts()).toEqual([])
  })
})

describe('what may already be on the server (D-579)', () => {
  it('is not taken back on the phone alone: with no connection it says so, and with one the server takes it back', async () => {
    const { outbox, state, rows } = world({ connected: false, stored: [leave(1)] })
    const given = await outbox.step(leave(1), step(leave(1), 'approve') as never)
    if (!given.ok) throw new Error('refused')
    // It arrived, and its answer was lost; then the phone lost its connection.
    state.connected = true
    state.answers = false
    await outbox.flush()
    state.connected = false
    expect(await outbox.step(given.value, step(given.value, 'reopen') as never)).toEqual(UNAVAILABLE)
    expect(outbox.acts().filter(waits)).toHaveLength(1)
    state.connected = true
    state.answers = true
    expect(await outbox.step(given.value, step(given.value, 'reopen') as never)).toMatchObject({ ok: true, value: { status: 'pending', version: 3 } })
    expect(rows.get(leave(1).id)?.status).toBe('pending')
    expect(outbox.acts()).toEqual([])
  })

  it('is kept from the moment it leaves, and shows as waiting only when it is late', async () => {
    const { outbox, state, device } = world({ stored: [leave(1)] })
    state.late = 20
    const given = outbox.step(leave(1), step(leave(1), 'approve') as never)
    expect(device.size).toBe(1)
    expect(outbox.acts()).toEqual([])
    expect(await given).toMatchObject({ ok: true })
    expect(device.size).toBe(0)
  })

  it('waits while the server does not know who asks, and is not refused for it', async () => {
    const { outbox, state } = world({ connected: false, stored: [leave(1)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    state.connected = true
    state.known = false
    await outbox.flush()
    expect(outbox.acts().filter(waits)).toHaveLength(1)
    state.known = true
    await outbox.flush()
    expect(outbox.acts()).toEqual([])
  })
})

describe('two windows, and two people (D-579)', () => {
  it('what another window took back is not sent by this one', async () => {
    const { outbox, state, device, calls } = world({ connected: false, stored: [leave(1)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    device.clear()
    state.connected = true
    await outbox.flush()
    expect(calls).toEqual([])
    expect(outbox.acts()).toEqual([])
  })

  it('what one did is neither shown to the next nor sent as them, and waits for its own', async () => {
    const { outbox, state, calls, signIn } = world({ connected: false, stored: [leave(1)] })
    const stop = outbox.start()
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    signIn('user-2')
    await Promise.resolve()
    expect(outbox.acts()).toEqual([])
    state.connected = true
    await outbox.flush()
    expect(calls).toEqual([])
    signIn(USER)
    await vi.waitFor(() => {
      expect(outbox.acts()).toHaveLength(1)
    })
    await outbox.flush()
    expect(calls).toEqual(['approve 101'])
    stop()
  })

  it('nothing is sent while an administrator looks as another soldier (D-507)', async () => {
    const { outbox, state, calls } = world({ connected: false, stored: [leave(1)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    state.connected = true
    state.viewing = true
    await outbox.flush()
    expect(calls).toEqual([])
    state.viewing = false
    await outbox.flush()
    expect(calls).toEqual(['approve 101'])
  })
})

describe('over a reload and a slow line (D-579)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('what was kept is read back for its own user alone, in the order it was done', async () => {
    const first = world({ connected: false, stored: [leave(1), leave(2)] })
    await first.outbox.step(leave(1), step(leave(1), 'approve') as never)
    await first.outbox.step(leave(2), step(leave(2), 'approve') as never)
    const kept = [...first.device.values()]
    const again = world({ kept: [...kept, { ...(kept[0] as object), id: uuid(900), user: 'user-2' }, { nonsense: true }], stored: [leave(1), leave(2)] })
    expect(again.outbox.acts()).toHaveLength(2)
    await again.outbox.flush()
    expect(again.calls).toEqual(['approve 101', 'approve 102'])
  })

  it('an act the server is slow to answer stops holding the screen, and is settled when the answer comes', async () => {
    const { outbox, state, device } = world({ stored: [leave(1)] })
    state.late = OUTBOX.patienceMs + 3_000
    const given = outbox.step(leave(1), step(leave(1), 'approve') as never)
    await vi.advanceTimersByTimeAsync(OUTBOX.patienceMs)
    expect(await given).toMatchObject({ ok: true, value: { status: 'approved' } })
    expect(device.size).toBe(1)
    await vi.advanceTimersByTimeAsync(3_000)
    expect(outbox.acts()).toEqual([])
  })

  it('a server that is reached and does not answer is asked again a little later', async () => {
    const { outbox, state, calls } = world({ connected: false, stored: [leave(1)] })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    state.connected = true
    state.reaches = false
    await outbox.flush()
    expect(calls).toEqual(['approve 101'])
    state.reaches = true
    await vi.advanceTimersByTimeAsync(OUTBOX.againMs)
    expect(outbox.acts()).toEqual([])
  })
})

describe('a list with what waits laid over it (D-579)', () => {
  it('moves an answered leave to where it will stand, and adds a request where it belongs', async () => {
    const { outbox } = world({ connected: false })
    await outbox.step(leave(1), step(leave(1), 'approve') as never)
    await outbox.request(asked(2) as never)
    const ids = (rows: readonly Leave[]) => rows.map(({ id, status }) => `${id.slice(-3)} ${status}`).sort()
    const rows = [leave(1), leave(3)]
    expect(ids(withWaiting(rows, EVERY_LEAVE, outbox.acts()))).toEqual(['101 approved', '102 pending', '103 pending'])
    expect(ids(withWaiting(rows, { ...EVERY_LEAVE, statuses: ['pending'] }, outbox.acts()))).toEqual(['102 pending', '103 pending'])
    expect(ids(withWaiting([], { ...EVERY_LEAVE, soldier_ids: [OTHER] }, outbox.acts()))).toEqual(['101 approved'])
  })
})

