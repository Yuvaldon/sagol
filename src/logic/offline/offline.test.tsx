import { LeaveId, SoldierId, type AuthIdentity, type Leave, type LeaveQuery, type Result, type Session, type SoldierScopedQuery } from '@contracts'
import { act, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { listHolds } from '../leaves/cache'
import { useLeaveTransition, useLeaveRowsOf } from '../leaves/workflowHooks'
import { keptOf } from '../queries/lastKnown'
import { QUERY_KEYS, createQueryClient } from '../queries/client'
import { leaveListKey } from '../leaves/cache'
import { useSoldierPrivate } from '../roster/hooks'
import { LogicProvider } from '../runtime/LogicProvider'
import { TEST_NOW, allowEverything, fakePorts, organizationIn } from '../testing/ports'
import { useConnection, useRefusals, useUnsent, useWaitsToBeSent } from './hooks'
import { openingCache, opensWithoutNetwork } from './opening'
import { EVERY_LEAVE, EVERY_SOLDIER } from './reads'

// The app with no connection, from the ports in (D-578, D-579). Test data only (iron rule 4).

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ME = SoldierId.parse(uuid(1))
const OTHER = SoldierId.parse(uuid(2))
const BUILD = 'abc1234'
const APPROVE = 'approve'
const KEPT_AT = '2026-11-08T08:20:00.000Z'
const identity = { auth_user_id: 'user-1', provider: 'google', email: 'dana@example.test', email_verified: true, display_name: null } as AuthIdentity
const linked = { status: 'linked', identity, soldier_id: ME, organization_id: uuid(3) } as Session
const organization = { id: uuid(3), timezone: 'Asia/Jerusalem' }

const LEAVE = {
  id: LeaveId.parse(uuid(101)),
  organization_id: uuid(3),
  deployment_id: uuid(4),
  soldier_id: OTHER,
  leave_type_id: uuid(5),
  batch_id: null,
  start_date: '2026-11-12',
  end_date: '2026-11-13',
  status: 'pending',
  availability_effect_override: null,
  reason: 'a wedding',
  properties: {},
  reviewed_by: null,
  reviewed_at: null,
  asked_change: null,
  created_at: TEST_NOW,
  created_by: OTHER,
  updated_at: TEST_NOW,
  updated_by: OTHER,
  version: 1,
} as Leave

function record() {
  const client = createQueryClient()
  client.setQueryData(QUERY_KEYS.session, linked)
  client.setQueryData(QUERY_KEYS.organization, organization)
  client.setQueryData(leaveListKey(EVERY_LEAVE), [LEAVE])
  client.setQueryData([...QUERY_KEYS.soldierPrivate, EVERY_SOLDIER], [{ soldier_id: OTHER, phone: '050-0000000' }])
  return keptOf(client, { build: BUILD, now: KEPT_AT })
}

function opened({ kept = record(), connected = false, acts = [] }: { kept?: unknown; connected?: boolean; acts?: unknown[] } = {}) {
  const state: { connected: boolean; stored: Leave; heardAt: string | null } = { connected, stored: LEAVE, heardAt: null }
  const listeners = new Set<() => void>()
  const device = new Map<string, unknown>(acts.map((one) => [(one as { id: string }).id, one]))
  const reached = <T,>(answer: () => Result<T>): Promise<Result<T>> => Promise.resolve(state.connected ? answer() : { ok: false, error: { code: 'unavailable' } })
  const transition = vi.fn((input: { expected_version: number }) =>
    reached<Leave>(() => {
      if (input.expected_version !== state.stored.version) return { ok: false, error: { code: 'stale_version' } }
      state.stored = { ...state.stored, status: 'approved', version: 2, reviewed_by: ME }
      return { ok: true, value: state.stored }
    }),
  )
  const list = vi.fn((query: LeaveQuery) => reached<Leave[]>(() => ({ ok: true, value: [state.stored].filter((leave) => listHolds(query, leave)) })))
  const ports = {
    ...fakePorts({
      auth: { mode: 'google', current: () => identity, subscribe: () => () => undefined },
      session: { current: () => reached(() => ({ ok: true, value: linked })), can: (checks: never) => (state.connected ? allowEverything(checks) : reached(() => ({ ok: true, value: [] }))) },
      repositories: {
        organizations: { current: () => (state.connected ? organizationIn().current() : reached(() => ({ ok: true, value: null }))) },
        leaves: { list, get: () => reached<Leave>(() => ({ ok: true, value: state.stored })) },
        soldier_private: { list: (query: SoldierScopedQuery) => reached(() => ({ ok: true, value: [{ soldier_id: query.soldier_ids?.[0], phone: '052' }] })) },
        unit_memberships: {},
        change_counters: {},
      },
      commands: { leaves: { transition } },
    }),
    lastKnown: { kept, build: BUILD, keep: vi.fn(() => Promise.resolve()), forget: vi.fn(() => Promise.resolve()) },
    connection: {
      current: () => state.connected,
      heardAt: () => state.heardAt,
      serverDown: () => false,
      subscribe: (listener: () => void) => {
        listeners.add(listener)
        return () => void listeners.delete(listener)
      },
    },
    outbox: {
      kept: acts,
      read: () => Promise.resolve([...device.values()]),
      keep: (id: string, one: unknown) => Promise.resolve(void device.set(id, one)),
      drop: (id: string) => Promise.resolve(void device.delete(id)),
      forget: () => Promise.resolve(device.clear()),
    },
  }
  const connect = (connectedNow: boolean) =>
    act(async () => {
      state.connected = connectedNow
      for (const listener of listeners) listener()
      await Promise.resolve()
    })
  return { ports, state, device, transition, list, connect }
}

function Screen() {
  const leaves = useLeaveRowsOf(OTHER)
  const details = useSoldierPrivate(OTHER, true)
  const transition = useLeaveTransition()
  const waits = useWaitsToBeSent()
  const { connected, updatedAt } = useConnection()
  const { refusals, dismiss } = useRefusals()
  const unsent = useUnsent()
  const [leave] = leaves.status === 'ready' ? leaves.value : []
  return (
    <>
      <p data-testid="leave">{leave === undefined ? leaves.status : [leave.status, leave.reason, waits(leave.id) ? 'waits' : 'stored'].join(' ')}</p>
      <p data-testid="phone">{details.status === 'ready' ? details.value?.phone : details.status}</p>
      <p data-testid="connection">{connected ? 'connected' : updatedAt}</p>
      <p data-testid="unsent">{unsent}</p>
      <button
        onClick={() => {
          if (leave !== undefined) void transition.run(leave, 'approve')
        }}
      >
        {APPROVE}
      </button>
      {refusals.map(({ id, error }) => (
        <button
          key={id}
          onClick={() => {
            dismiss(id)
          }}
        >
          {error.code}
        </button>
      ))}
    </>
  )
}

const shown = (id: string) => screen.getByTestId(id).textContent
const press = (name: string) =>
  act(async () => {
    screen.getByRole('button', { name }).click()
    await Promise.resolve()
  })

const show = (ports: ReturnType<typeof opened>['ports']) =>
  render(
    <LogicProvider ports={ports as never}>
      <Screen />
    </LogicProvider>,
  )

describe('the app with no connection (D-578, D-579)', () => {
  it('opens on what the phone knows, also a list and details nobody opened before, and says from when it is', async () => {
    const { ports } = opened()
    expect(opensWithoutNetwork(ports as never)).toBe(true)
    show(ports)
    await waitFor(() => {
      expect(shown('leave')).toBe('pending a wedding stored')
    })
    expect(shown('phone')).toBe('050-0000000')
    expect(shown('connection')).toBe(KEPT_AT)
  })

  it('has nothing to open on where nothing was kept', () => {
    expect(opensWithoutNetwork(opened({ kept: null }).ports as never)).toBe(false)
  })

  it('an approval stands at once and waits; the connection back sends it, and the screen asks everything again', async () => {
    const { ports, transition, list, connect, device } = opened()
    show(ports)
    await waitFor(() => {
      expect(shown('leave')).toContain('pending')
    })
    await press(APPROVE)
    await waitFor(() => {
      expect(shown('leave')).toBe('approved a wedding waits')
    })
    expect(shown('unsent')).toBe('1')
    expect(transition).not.toHaveBeenCalled()
    expect(device.size).toBe(1)
    const before = list.mock.calls.length
    await connect(true)
    await waitFor(() => {
      expect(shown('leave')).toBe('approved a wedding stored')
    })
    expect(shown('connection')).toBe('connected')
    expect(shown('phone')).toBe('052')
    expect(list.mock.calls.length).toBeGreaterThan(before)
    expect(device.size).toBe(0)
  })

  it('what someone else decided meanwhile stands, and the one who waited is told until they read it', async () => {
    const made = opened()
    show(made.ports)
    await waitFor(() => {
      expect(shown('leave')).toContain('pending')
    })
    await press(APPROVE)
    made.state.stored = { ...LEAVE, status: 'rejected', version: 2, reviewed_by: OTHER }
    await made.connect(true)
    expect(await screen.findByRole('button', { name: 'stale_version' })).toBeTruthy()
    await waitFor(() => {
      expect(shown('leave')).toBe('rejected a wedding stored')
    })
    await press('stale_version')
    expect(screen.queryByRole('button', { name: 'stale_version' })).toBeNull()
  })

  it('opened again with no connection, what waits still shows as waiting', async () => {
    const first = opened()
    const view = show(first.ports)
    await waitFor(() => {
      expect(shown('leave')).toContain('pending')
    })
    await press(APPROVE)
    view.unmount()
    show(opened({ acts: [...first.device.values()] }).ports)
    await waitFor(() => {
      expect(shown('leave')).toBe('approved a wedding waits')
    })
  })

  it('still has after an hour what was not on the screen', async () => {
    const { ports } = opened()
    const view = show(ports)
    await waitFor(() => {
      expect(shown('phone')).toBe('050-0000000')
    })
    const { client } = openingCache(ports as never)
    vi.useFakeTimers()
    try {
      await vi.advanceTimersByTimeAsync(60 * 60 * 1_000)
      expect(client.getQueryData([...QUERY_KEYS.soldierPrivate, EVERY_SOLDIER])).toBeDefined()
      expect(client.getQueryData(leaveListKey(EVERY_LEAVE))).toBeDefined()
    } finally {
      vi.useRealTimers()
    }
    view.unmount()
  })
})
