import { AnnouncementId, AuthUserId, DEVELOPMENT_ONLY_AUTH_MODES, OrganizationId, SoldierId, type UnreadAnnouncement } from '@contracts'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { PushAvailability, ShellState } from '../ports'
import { fakePorts, wrapperOf } from '../testing/ports'
import { useUnreadMessage } from './announcements'
import { invitationWay, useNotificationInvitation } from './invitation'

// What stands before the app at entry (D-575, D-576). Sample data, test files only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const session = {
  current: () =>
    Promise.resolve({
      ok: true,
      value: {
        status: 'linked',
        identity: { auth_user_id: AuthUserId.parse(uuid(1)), provider: DEVELOPMENT_ONLY_AUTH_MODES[0], email: 'noa@example.test', email_verified: true, display_name: null },
        soldier_id: SoldierId.parse(uuid(2)),
        organization_id: OrganizationId.parse(uuid(900)),
      },
    }),
}

describe('the invitation to notifications (D-575)', () => {
  it('comes where the phone can still be asked, and not once it was answered', () => {
    const ways: Record<PushAvailability, string | null> = { off: 'phone', ios_install: 'steps', on: null, denied: null, checking: null, unsupported: null }
    for (const [availability, way] of Object.entries(ways)) expect(invitationWay(availability as PushAvailability, false)).toBe(way)
    expect(invitationWay('off', true)).toBeNull()
  })

  const setup = (granted: boolean, shellState: ShellState = SHELL) => {
    const steps: string[] = []
    let state: PushAvailability = 'off'
    const install = vi.fn(() => {
      steps.push('install')
      return Promise.resolve()
    })
    const push = {
      current: () => state,
      enable: () => {
        steps.push('ask')
        state = granted ? 'on' : 'denied'
        return Promise.resolve(granted ? { endpoint: 'https://fcm.googleapis.com/x', p256dh: 'k', auth: 'a' } : null)
      },
      disable: () => Promise.resolve(null),
    }
    const ports = fakePorts({
      session,
      push,
      shell: { install, current: () => shellState },
      commands: { notifications: { subscribe: () => Promise.resolve({ ok: true, value: { subscribed: true } }) } },
    })
    return { steps, wrapper: wrapperOf(ports) }
  }
  const SHELL = { updateReady: false, install: 'prompt', installed: false } as const

  it.each([
    [true, 'on'],
    [false, 'refused'],
  ] as const)('adds the app to the home screen, then has the phone ask (granted: %s)', async (granted, outcome) => {
    const { steps, wrapper } = setup(granted)
    const { result } = renderHook(() => useNotificationInvitation(), { wrapper })
    await waitFor(() => expect(result.current.way).toBe('phone'))
    expect(result.current.adds).toBe(true)
    let answer: unknown
    await act(async () => {
      answer = await result.current.accept()
    })
    expect(answer).toEqual({ ok: true, value: outcome })
    expect(steps).toEqual(['install', 'ask'])
    expect(result.current.way).toBeNull()
  })

  it('speaks of the home screen to everyone but who opened it from there', async () => {
    const closed = setup(true, { updateReady: false, install: 'none', installed: false })
    const { result } = renderHook(() => useNotificationInvitation(), { wrapper: closed.wrapper })
    await waitFor(() => expect(result.current.way).toBe('phone'))
    expect(result.current.adds).toBe(true)
    const home = setup(true, { updateReady: false, install: 'none', installed: true })
    const opened = renderHook(() => useNotificationInvitation(), { wrapper: home.wrapper })
    await waitFor(() => expect(opened.result.current.way).toBe('phone'))
    expect(opened.result.current.adds).toBe(false)
  })

  it('is put away by "not now", with nothing asked of the phone', async () => {
    const { steps, wrapper } = setup(true)
    const { result } = renderHook(() => useNotificationInvitation(), { wrapper })
    await waitFor(() => expect(result.current.way).toBe('phone'))
    act(() => {
      result.current.answer()
    })
    expect(result.current.way).toBeNull()
    expect(steps).toEqual([])
  })
})

describe('a message at entry (D-576)', () => {
  it('shows one at a time, the oldest first, and lets each go at once when it was read', async () => {
    const messageOf = (n: number): UnreadAnnouncement => ({ id: AnnouncementId.parse(uuid(n)), body: `message ${String(n)}`, created_at: '2026-11-08T08:00:00Z', author_name: 'Dana Levi' })
    let waiting = [messageOf(10), messageOf(11)]
    const read = vi.fn(({ id }: { readonly id: string }) => {
      waiting = waiting.filter((one) => one.id !== id)
      return Promise.resolve({ ok: true, value: null })
    })
    const ports = fakePorts({ session, repositories: { announcements: { unread: () => Promise.resolve({ ok: true, value: waiting }) } }, commands: { announcements: { read } } })
    const { result } = renderHook(() => useUnreadMessage(), { wrapper: wrapperOf(ports) })
    await waitFor(() => expect(result.current.message?.body).toBe('message 10'))
    act(() => {
      result.current.read()
    })
    expect(result.current.message?.body).toBe('message 11')
    await act(async () => {
      result.current.read()
      await Promise.resolve()
    })
    expect(result.current.message).toBeNull()
    expect(read.mock.calls.map(([input]) => input.id)).toEqual([uuid(10), uuid(11)])
  })
})
