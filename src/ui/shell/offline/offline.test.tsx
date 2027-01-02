import { LeaveId, SoldierId, type AuthIdentity, type Leave, type Session } from '@contracts'
import { dictionary as he } from '@i18n'
import { LogicProvider, type LogicPorts } from '@logic'
import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RefusalNotice } from './RefusalNotice'
import { useSignOutStep } from './SignOutStep'

// What a phone says of what waited on it (D-579). Test data only (iron rule 4).

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const AT = '2026-11-08T10:00:00.000Z'
const identity: AuthIdentity = { auth_user_id: 'user-1', provider: 'google', email: 'dana@example.test', email_verified: true, display_name: null } as AuthIdentity

const leave = (n: number, status: Leave['status']): Leave => ({
  id: LeaveId.parse(uuid(100 + n)), organization_id: uuid(3) as Leave['organization_id'], deployment_id: uuid(4) as Leave['deployment_id'], soldier_id: SoldierId.parse(uuid(2)),
  leave_type_id: uuid(5) as Leave['leave_type_id'], batch_id: null, start_date: '2026-11-12' as Leave['start_date'], end_date: '2026-11-13' as Leave['end_date'], status,
  availability_effect_override: null, reason: null, properties: {}, reviewed_by: null, reviewed_at: null, asked_change: null,
  created_at: AT, created_by: null, updated_at: AT, updated_by: null, version: 2,
})

function answer(n: number, status: 'approved' | 'rejected', refused: string | null) {
  const shown = leave(n, status)
  return {
    id: uuid(200 + n), user: 'user-1', at: `2026-11-08T10:0${String(n)}:00.000Z`, tried: true, refused: refused === null ? null : { code: refused },
    act: { kind: 'answer', input: { id: shown.id, expected_version: 1, transition: status === 'approved' ? 'approve' : 'reject', acknowledged_rule_ids: [], comment: null }, before: leave(n, 'pending'), shown: [shown] },
  }
}

function portsWith(kept: unknown[], connected: boolean) {
  const drop = vi.fn(() => Promise.resolve())
  const signOut = vi.fn(() => Promise.resolve({ ok: true, value: null }))
  const quiet = { subscribe: () => () => undefined }
  const none = () => Promise.resolve({ ok: false, error: { code: 'unavailable' } })
  const signedOut: Session = { status: 'signed_out' }
  const ports = {
    auth: { mode: 'google', current: () => identity, signOut, ...quiet },
    data: {
      changes: quiet,
      session: { ...quiet, current: () => Promise.resolve({ ok: true, value: signedOut }), can: none },
      repositories: new Proxy({}, { get: () => new Proxy({}, { get: () => none }) }),
      commands: { notifications: { unsubscribe: none } },
    },
    time: { now: () => AT },
    push: { installed: () => Promise.resolve(null), ...quiet },
    hidden: new Set(),
    connection: { ...quiet, current: () => connected, heardAt: () => null, serverDown: () => false },
    outbox: { kept, read: () => Promise.resolve(null), drop, keep: () => Promise.resolve(), forget: () => Promise.resolve() },
  }
  return { ports: ports as unknown as LogicPorts, drop, signOut }
}

describe('what was refused once it was sent', () => {
  it('is told one at a time, the oldest first, in plain words, and goes once it was read', async () => {
    const { ports, drop } = portsWith([answer(2, 'rejected', 'not_found'), answer(1, 'approved', 'stale_version'), answer(3, 'approved', null)], false)
    render(
      <LogicProvider ports={ports}>
        <RefusalNotice />
      </LogicProvider>,
    )
    const told = () => screen.getByRole('alert').textContent
    expect(told()).toContain(he.offline.refused.approve)
    expect(told()).toContain(he.offline.refused.already)
    fireEvent.click(screen.getByRole('button', { name: he.common.close }))
    expect(told()).toContain(he.offline.refused.reject)
    expect(told()).toContain(he.offline.refused.gone)
    fireEvent.click(screen.getByRole('button', { name: he.common.close }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(drop).toHaveBeenCalledTimes(2)
    await act(() => Promise.resolve())
  })
})

describe('leaving the account', () => {
  function Leave() {
    const { signOut, question } = useSignOutStep(() => undefined)
    return (
      <>
        <button onClick={signOut}>{he.account.signOut}</button>
        {question}
      </>
    )
  }
  const press = async (kept: unknown[], connected: boolean) => {
    const { ports, signOut } = portsWith(kept, connected)
    const rootRoute = createRootRoute()
    // A question over the screen closes with the way back, so it stands in a router.
    const route = createRoute({
      getParentRoute: () => rootRoute,
      path: '/',
      component: () => (
        <LogicProvider ports={ports}>
          <Leave />
        </LogicProvider>
      ),
    })
    const router = createRouter({ routeTree: rootRoute.addChildren([route]), history: createMemoryHistory({ initialEntries: ['/'] }) })
    render(<RouterProvider router={router as never} />)
    fireEvent.click(await screen.findByRole('button', { name: he.account.signOut }))
    await act(() => Promise.resolve())
    return signOut
  }

  it('asks first where something still waits to be sent, and deletes nothing until then', async () => {
    const signOut = await press([answer(1, 'approved', null)], false)
    expect(screen.getByRole('alertdialog').textContent).toContain(he.offline.leaveTitle)
    expect(signOut).not.toHaveBeenCalled()
  })

  it('asks nothing where nothing waits', async () => {
    const signOut = await press([answer(1, 'approved', 'stale_version')], true)
    expect(screen.queryByRole('alertdialog')).toBeNull()
    await waitFor(() => {
      expect(signOut).toHaveBeenCalledOnce()
    })
  })
})
