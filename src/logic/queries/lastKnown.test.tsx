import { LAST_KNOWN } from '@config'
import type { AppError, AuthIdentity, Session } from '@contracts'
import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LogicProvider } from '../runtime/LogicProvider'
import { useSoldiers } from '../roster/hooks'
import { useSession, useSignOut } from '../session/hooks'
import { TEST_NOW, allowEverything, fakePorts, organizationIn } from '../testing/ports'
import { QUERY_KEYS, createQueryClient } from './client'
import { keptOf, readKept, restoreKept } from './lastKnown'
import { unwrap } from './results'

// Test data only (iron rule 4).

const BUILD = 'abc1234'
const context = { build: BUILD, now: TEST_NOW }
const identity = { auth_user_id: 'user-1', provider: 'google', email: 'dana@example.test', email_verified: true, display_name: null } as AuthIdentity
const linked = { status: 'linked', identity, soldier_id: 'me', organization_id: 'org' } as Session
const organization = { id: 'org', timezone: 'Asia/Jerusalem' }

function filled(session: Session = linked) {
  const client = createQueryClient()
  client.setQueryData(QUERY_KEYS.session, session)
  client.setQueryData(QUERY_KEYS.organization, organization)
  client.setQueryData([...QUERY_KEYS.can, '2026-11-07', ['check']], { check: true })
  client.setQueryData([...QUERY_KEYS.soldiers, 'live'], [{ id: 'me', first_name: 'Dana', properties: { shoe: 42 } }])
  client.setQueryData([...QUERY_KEYS.leaves, 'window'], [
    { id: 'l1', soldier_id: 'me', reason: 'my wedding', properties: {} },
    { id: 'l2', soldier_id: 'other', reason: 'a private matter', properties: {} },
  ])
  client.setQueryData([...QUERY_KEYS.soldierPrivate, 'other'], { phone: '050' })
  client.setQueryData([...QUERY_KEYS.leaveNotes, 'l2'], { body: 'a note' })
  client.setQueryData([...QUERY_KEYS.accessGrants, 'all'], [])
  client.setQueryData([...QUERY_KEYS.announcements, 'unread'], [{ body: 'a message' }])
  return client
}

describe('what a phone keeps (D-543)', () => {
  it('keeps everything its person may see on the screens, and nothing that needs the server (D-578)', () => {
    const kept = keptOf(filled(), context)
    expect(kept?.entries.map(([key]) => key[1])).toEqual([undefined, 'organizations', '2026-11-07', 'soldiers', 'leaves', 'soldier_private', 'leave_notes'])
    const text = JSON.stringify(kept)
    for (const shown of ['my wedding', 'a private matter', '050', 'a note', 'shoe']) expect(text).toContain(shown)
    expect(text).not.toContain('a message')
  })

  it('keeps an answer that was asked again with no connection, and lets go of one that was refused', async () => {
    const client = filled()
    const ask = (key: string, code: string) =>
      client.fetchQuery({ queryKey: [...QUERY_KEYS[key as 'soldiers' | 'leaves'], key === 'soldiers' ? 'live' : 'window'], queryFn: () => unwrap(Promise.resolve({ ok: false, error: { code } as AppError })), staleTime: 0 }).catch(() => null)
    await ask('soldiers', 'unavailable')
    await ask('leaves', 'forbidden')
    expect(keptOf(client, context)?.entries.map(([key]) => key[1])).not.toContain('leaves')
    expect(keptOf(client, context)?.entries.map(([key]) => key[1])).toContain('soldiers')
  })

  it('keeps nothing for who is not linked, or while an administrator looks as another soldier', () => {
    expect(keptOf(filled({ status: 'unlinked', identity }), context)).toBeNull()
    expect(keptOf(filled({ ...linked, administrator_id: 'admin' } as Session), context)).toBeNull()
  })

  it('is read by the same build, for the same person, and not when it is old', () => {
    const kept = keptOf(filled(), context)
    expect(readKept(kept, 'user-1', context)).not.toBeNull()
    expect(readKept(kept, 'user-2', context)).toBeNull()
    expect(readKept(kept, null, context)).toBeNull()
    expect(readKept(kept, 'user-1', { ...context, build: 'def5678' })).toBeNull()
    expect(readKept(kept, 'user-1', { ...context, now: '2026-11-16T10:00:00.000Z' })).toBeNull()
    expect(readKept({ nonsense: true }, 'user-1', context)).toBeNull()
  })

  it('shows every kept answer as one to ask again, and the last hints for today', () => {
    const kept = readKept(keptOf(filled(), context), 'user-1', context)
    const client = createQueryClient()
    if (kept !== null) restoreKept(client, kept, TEST_NOW)
    expect(client.getQueryData([...QUERY_KEYS.can, '2026-11-08', ['check']])).toEqual({ check: true })
    expect(client.getQueryCache().getAll().every((query) => query.state.isInvalidated)).toBe(true)
  })
})

describe('opening on what was kept (D-543)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function Names() {
    const session = useSession()
    const soldiers = useSoldiers()
    const { signOut } = useSignOut()
    return (
      <>
        <p>{session.status === 'ready' ? session.value.status : session.status}</p>
        <p>{soldiers.status === 'ready' ? soldiers.value.map((row) => row.first_name).join() : soldiers.status}</p>
        <button onClick={() => void signOut()} />
      </>
    )
  }

  function opened(kept: unknown, answers: { session?: () => Promise<unknown>; soldiers?: () => Promise<unknown>; viewAs?: object; subscribe?: (listener: (session: Session) => void) => () => void } = {}) {
    const lastKnown = { kept, build: BUILD, keep: vi.fn(() => Promise.resolve()), forget: vi.fn(() => Promise.resolve()) }
    const ports = fakePorts({
      auth: { mode: 'google', current: () => identity, signOut: () => Promise.resolve({ ok: true, value: null }) },
      session: { current: answers.session ?? (() => Promise.resolve({ ok: true, value: linked })), can: allowEverything, ...(answers.subscribe === undefined ? {} : { subscribe: answers.subscribe }) },
      repositories: {
        organizations: organizationIn(),
        soldiers: { list: answers.soldiers ?? (() => Promise.resolve({ ok: true, value: [{ id: 'me', first_name: 'Noa', properties: {} }] })) },
      },
      ...(answers.viewAs === undefined ? {} : { viewAs: answers.viewAs }),
    })
    render(
      <LogicProvider ports={{ ...ports, lastKnown }}>
        <Names />
      </LogicProvider>,
    )
    return lastKnown
  }

  const record = () => {
    const client = filled()
    const soldiers = client.getQueryCache().find({ queryKey: [...QUERY_KEYS.soldiers, 'live'] })
    client.setQueryData([...QUERY_KEYS.soldiers, { include_archived: false }], soldiers?.state.data)
    return keptOf(client, context)
  }

  it('shows what was kept at once, and then what the server answers', async () => {
    opened(record())
    expect(screen.getByText('linked')).toBeTruthy()
    expect(screen.getByText('Dana')).toBeTruthy()
    expect(await screen.findByText('Noa')).toBeTruthy()
  })

  it('lets go of it when the account was let go since', async () => {
    opened(record(), { session: () => Promise.resolve({ ok: true, value: { status: 'unlinked', identity } }), soldiers: () => new Promise(() => undefined) })
    expect(await screen.findByText('unlinked')).toBeTruthy()
    await waitFor(() => {
      expect(screen.queryByText('Dana')).toBeNull()
    })
  })

  it('keeps what was read when the account is linked with the app open: who claims a unit goes on from there', async () => {
    const soldiers = vi.fn(() => Promise.resolve({ ok: true, value: [{ id: 'me', first_name: 'Noa', properties: {} }] }))
    let tell: (session: Session) => void = () => undefined
    opened(null, {
      session: () => Promise.resolve({ ok: true, value: { status: 'unlinked', identity } }),
      soldiers,
      subscribe: (listener) => {
        tell = listener
        return () => undefined
      },
    })
    expect(await screen.findByText('Noa')).toBeTruthy()
    act(() => {
      tell(linked)
    })
    expect(await screen.findByText('linked')).toBeTruthy()
    expect(screen.getByText('Noa')).toBeTruthy()
    expect(soldiers).toHaveBeenCalledTimes(1)
  })

  it('opens on nothing while looking as another soldier', () => {
    opened(record(), { viewAs: { current: () => 'other', subscribe: () => () => undefined, choose: () => undefined } })
    expect(screen.queryByText('Dana')).toBeNull()
  })

  it('keeps the answers a little after they arrive, and forgets them at sign-out', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const lastKnown = opened(null)
    await screen.findByText('Noa')
    act(() => {
      vi.advanceTimersByTime(LAST_KNOWN.keepAfterMs)
    })
    expect(lastKnown.keep).toHaveBeenCalledWith(expect.objectContaining({ build: BUILD, user: 'user-1' }))
    screen.getByRole('button').click()
    await waitFor(() => {
      expect(lastKnown.forget).toHaveBeenCalled()
    })
  })
})
