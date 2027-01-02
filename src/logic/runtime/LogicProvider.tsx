import { LAST_KNOWN } from '@config'
import type { Session } from '@contracts'
import { QueryClientProvider, QueryObserver, type QueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { QUERY_KEYS, createQueryClient, forgetIdentityData, invalidateChanged } from '../queries/client'
import { keptOf, readKept, restoreKept } from '../queries/lastKnown'
import type { LogicPorts } from '../ports'
import { viewedSoldierOf } from '../session/viewed'
import { resendThisDevice } from '../shell/push'
import { PortsContext } from './context'

function authUserOf(session: Session | undefined): string | null {
  return session === undefined || session.status === 'signed_out' ? null : session.identity.auth_user_id
}

/** Who the browser's install belongs to: nobody while an administrator looks as another soldier (D-507). */
function linkedUserOf(session: Session): string | null {
  return session.status === 'linked' && viewedSoldierOf(session) === null ? session.identity.auth_user_id : null
}

/** Another identity, or the same one looking as another soldier: nothing read before may stay on the screen. */
function isAnotherActor(previous: Session | undefined, next: Session): boolean {
  if (authUserOf(previous) !== authUserOf(next)) return true
  return previous?.status === 'linked' && next.status === 'linked' && previous.soldier_id !== next.soldier_id
}

/**
 * The cache as the app opens (D-543): what this device kept of the last time, for the one who is signed in and not while
 * an administrator looks as another soldier. Everything in it is asked again as a screen uses it.
 */
function openingCache({ lastKnown, auth, time, viewAs }: LogicPorts): QueryClient {
  const client = createQueryClient()
  if (lastKnown === undefined || (viewAs?.current() ?? null) !== null) return client
  const now = time.now()
  const record = readKept(lastKnown.kept, auth.current()?.auth_user_id ?? null, { build: lastKnown.build, now })
  if (record !== null) restoreKept(client, record, now)
  return client
}

/** Keeps what the screens were last drawn from, a little after an answer arrives; forgets it once it is not one's own. */
function keepLastKnown(client: QueryClient, { lastKnown, time }: LogicPorts): () => void {
  if (lastKnown === undefined) return () => undefined
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = client.getQueryCache().subscribe(({ type }) => {
    if (type !== 'updated' || timer !== null) return
    timer = setTimeout(() => {
      timer = null
      const record = keptOf(client, { build: lastKnown.build, now: time.now() })
      void (record === null ? lastKnown.forget() : lastKnown.keep(record))
    }, LAST_KNOWN.keepAfterMs)
  })
  return () => {
    stop()
    if (timer !== null) clearTimeout(timer)
  }
}

/** Connects the ports to the query cache: one live source of truth across views and tabs. */
export function LogicProvider({ ports, children }: { ports: LogicPorts; children: ReactNode }) {
  const [client] = useState(() => openingCache(ports))

  useEffect(() => {
    // Once per linked sign-in, the browser's install is sent again (D-434): the session is read wherever it comes from,
    // the start's read or a later change. The observer never asks for it itself.
    let resentFor: string | null = null
    const sessions = new QueryObserver<Session>(client, { queryKey: QUERY_KEYS.session, enabled: false })
    // A session read again may answer otherwise than the one the app opened on (D-543): an account let go since, or another
    // soldier. What was read for the one before is not the next one's to see. An account that is linked now has nothing to lose.
    let shown = client.getQueryData<Session>(QUERY_KEYS.session)
    const stopResend = sessions.subscribe(({ data }) => {
      if (shown?.status === 'linked' && data !== undefined && (data.status !== 'linked' || isAnotherActor(shown, data))) forgetIdentityData(client)
      shown = data ?? shown
      const linked = data === undefined ? null : linkedUserOf(data)
      if (linked !== null && linked !== resentFor) void resendThisDevice(ports.push, ports.data)
      resentFor = linked
    })
    const stopChanges = ports.data.changes.subscribe((changes) => {
      invalidateChanged(client, changes)
    })
    const stopSession = ports.data.session.subscribe((session) => {
      const previous = client.getQueryData<Session>(QUERY_KEYS.session)
      if (isAnotherActor(previous, session)) forgetIdentityData(client)
      client.setQueryData(QUERY_KEYS.session, session)
      void client.invalidateQueries({ queryKey: QUERY_KEYS.identities })
      void client.invalidateQueries({ queryKey: QUERY_KEYS.onboarding })
    })
    const stopKeeping = keepLastKnown(client, ports)
    return () => {
      stopKeeping()
      stopChanges()
      stopSession()
      stopResend()
    }
  }, [client, ports])

  return (
    <PortsContext.Provider value={ports}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </PortsContext.Provider>
  )
}
