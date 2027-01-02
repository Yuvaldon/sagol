import { LAST_KNOWN } from '@config'
import type { Session } from '@contracts'
import { QueryClientProvider, QueryObserver, type QueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { dropLeave, showLeave } from '../leaves/cache'
import { OfflineContext } from '../offline/hooks'
import { openingCache } from '../offline/opening'
import { createOutbox, type Outbox } from '../offline/outbox'
import { readsWithoutNetwork } from '../offline/reads'
import { wholeReader } from '../offline/whole'
import { QUERY_KEYS, forgetIdentityData, invalidateChanged, refreshEverything } from '../queries/client'
import { keptOf } from '../queries/lastKnown'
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

/** The ports as the screens use them: with a connection that can be lost, they answer from the phone where they can. */
function assembled(ports: LogicPorts, client: QueryClient): { readonly ports: LogicPorts; readonly outbox: Outbox | null } {
  const { connection, outbox: kept } = ports
  if (connection === undefined || kept === undefined) return { ports, outbox: null }
  const outbox = createOutbox({
    ports: { ...ports, connection, outbox: kept },
    actor: () => {
      const session = client.getQueryData<Session>(QUERY_KEYS.session)
      return session?.status === 'linked' ? session : null
    },
    onSettled: () => {
      for (const queryKey of [QUERY_KEYS.leaves, QUERY_KEYS.leaveEvents, QUERY_KEYS.can]) void client.invalidateQueries({ queryKey })
    },
    onUndone: (id, before) => {
      if (before === null) dropLeave(client, id)
      else showLeave(client, before)
    },
  })
  return { ports: { ...ports, data: readsWithoutNetwork({ data: ports.data, client, connection, acts: outbox.acts }) }, outbox }
}

/** Keeps what the screens were last drawn from, a little after an answer arrives; forgets it once it is not one's own. */
function keepLastKnown(client: QueryClient, { lastKnown, time, connection, data }: LogicPorts): () => void {
  if (lastKnown === undefined) return () => undefined
  const whole = connection === undefined ? null : wholeReader({ data, client, connection, now: time.now })
  let timer: ReturnType<typeof setTimeout> | null = null
  const stop = client.getQueryCache().subscribe(({ type }) => {
    if (type !== 'updated' || timer !== null) return
    timer = setTimeout(() => {
      timer = null
      // What is kept was true when the server last answered. Until it did, the record the app opened on stands.
      const now = connection === undefined ? time.now() : connection.heardAt()
      if (now === null) return
      whole?.read()
      const record = keptOf(client, { build: lastKnown.build, now })
      void (record === null ? lastKnown.forget() : lastKnown.keep(record))
    }, LAST_KNOWN.keepAfterMs)
  })
  return () => {
    stop()
    if (timer !== null) clearTimeout(timer)
  }
}

/** Connects the ports to the query cache: one live source of truth across views and tabs. */
export function LogicProvider({ ports: given, children }: { ports: LogicPorts; children: ReactNode }) {
  const [{ client, openedOn }] = useState(() => openingCache(given))
  const { ports, outbox } = useMemo(() => assembled(given, client), [given, client])
  const offline = useMemo(() => ({ outbox, openedOn }), [outbox, openedOn])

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

  useEffect(() => {
    if (outbox === null) return undefined
    const reached = () => {
      // What waited goes first, so that what is read after it already holds it.
      if (ports.connection?.current() === true) {
        void outbox.flush().then(() => {
          refreshEverything(client)
        })
      }
    }
    const stopOutbox = outbox.start()
    const stopConnection = ports.connection?.subscribe(reached)
    return () => {
      stopConnection?.()
      stopOutbox()
    }
  }, [client, ports, outbox])

  return (
    <PortsContext.Provider value={ports}>
      <OfflineContext.Provider value={offline}>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </OfflineContext.Provider>
    </PortsContext.Provider>
  )
}
