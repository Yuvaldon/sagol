import { AuthUserId, DEVELOPMENT_ONLY_AUTH_MODES, OrganizationId, SoldierId, type AuthIdentity, type Result, type Session } from '@contracts'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakePorts, wrapperOf } from '../testing/ports'
import { useSession, useSignOut } from './hooks'
import { useViewAs } from './viewAs'

// Test data only (iron rule 4).

const OWNER = SoldierId.parse('22222222-2222-4222-8222-222222222222')
const FIGHTER = SoldierId.parse('55555555-5555-4555-8555-555555555555')
const GONE = SoldierId.parse('66666666-6666-4666-8666-666666666666')
const IDENTITY: AuthIdentity = {
  auth_user_id: AuthUserId.parse('11111111-1111-4111-8111-111111111111'),
  provider: DEVELOPMENT_ONLY_AUTH_MODES[0],
  email: 'owner@example.test',
  email_verified: true,
  display_name: null,
}
const FORBIDDEN: Result<never> = { ok: false, error: { code: 'forbidden' } }

/** A data layer that answers as the soldier looked as, and refuses one who is gone, as the adapters do. */
function setup({ offered = true, administrator = true, viewed = null as SoldierId | null } = {}) {
  let current = viewed
  const listeners = new Set<() => void>()
  const viewAs = {
    current: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    choose: (next: SoldierId | null) => {
      current = next
      for (const listener of [...listeners]) listener()
    },
  }
  const read = (): Promise<Result<Session>> =>
    Promise.resolve(
      current === GONE
        ? FORBIDDEN
        : {
            ok: true,
            value: {
              status: 'linked',
              identity: IDENTITY,
              soldier_id: current ?? OWNER,
              organization_id: OrganizationId.parse('33333333-3333-4333-8333-333333333333'),
              ...(administrator && offered ? { administrator_id: OWNER } : {}),
            },
          },
    )
  const ports = fakePorts({
    session: {
      current: read,
      subscribe: (listener: (session: Session) => void) => {
        const emit = () => {
          void read().then((result) => {
            if (result.ok) listener(result.value)
          })
        }
        listeners.add(emit)
        return () => listeners.delete(emit)
      },
    },
    auth: { mode: 'google', signOut: () => Promise.resolve({ ok: true, value: null }) },
    ...(offered ? { viewAs } : {}),
  })
  return { ports, chosen: () => current }
}

const useBoth = () => ({ session: useSession(), viewAs: useViewAs(), signOut: useSignOut().signOut })

describe('looking at the app as another soldier (D-507)', () => {
  it('is there for an administrator on a deploy that offers it, and for nobody else', async () => {
    for (const [options, there] of [[{}, true], [{ administrator: false }, false], [{ offered: false }, false]] as const) {
      const { ports } = setup(options)
      const { result, unmount } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
      await waitFor(() => {
        expect(result.current.session.status).toBe('ready')
      })
      expect(result.current.viewAs !== null).toBe(there)
      unmount()
    }
  })

  it('starts, tells whom, and returns', async () => {
    const { ports } = setup()
    const { result } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
    await waitFor(() => {
      expect(result.current.viewAs).toMatchObject({ administratorId: OWNER, viewed: null })
    })
    await act(async () => {
      expect(await result.current.viewAs?.start(FIGHTER)).toEqual({ ok: true, value: null })
    })
    await waitFor(() => {
      expect(result.current.viewAs).toMatchObject({ administratorId: OWNER, viewed: FIGHTER })
    })
    act(() => {
      result.current.viewAs?.stop()
    })
    await waitFor(() => {
      expect(result.current.viewAs?.viewed).toBeNull()
    })
  })

  it('is the administrator again before the next soldier is chosen: the list is theirs to read', async () => {
    const { ports, chosen } = setup({ viewed: FIGHTER })
    const { result } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
    await waitFor(() => {
      expect(result.current.viewAs?.viewed).toBe(FIGHTER)
    })
    act(() => {
      result.current.viewAs?.toChoose()
    })
    expect(chosen()).toBeNull()
  })

  it('stays where it was when the soldier is refused', async () => {
    const { ports, chosen } = setup()
    const { result } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
    await waitFor(() => {
      expect(result.current.viewAs).not.toBeNull()
    })
    await act(async () => {
      expect(await result.current.viewAs?.start(GONE)).toEqual(FORBIDDEN)
    })
    expect(chosen()).toBeNull()
  })

  it('opens as the administrator when the soldier kept from before is refused now', async () => {
    const { ports, chosen } = setup({ viewed: GONE })
    const { result } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
    await waitFor(() => {
      expect(result.current.session).toMatchObject({ status: 'ready', value: { soldier_id: OWNER } })
    })
    expect(chosen()).toBeNull()
  })

  it('ends with the sign-out', async () => {
    const { ports, chosen } = setup({ viewed: FIGHTER })
    const { result } = renderHook(useBoth, { wrapper: wrapperOf(ports) })
    await waitFor(() => {
      expect(result.current.viewAs?.viewed).toBe(FIGHTER)
    })
    await act(async () => {
      await result.current.signOut()
    })
    expect(chosen()).toBeNull()
  })
})
