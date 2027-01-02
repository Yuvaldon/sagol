import type { Timestamp } from '@contracts'
import type { QueryClient } from '@tanstack/react-query'
import { showLeave } from '../leaves/cache'
import type { LogicPorts } from '../ports'
import { createQueryClient } from '../queries/client'
import { holdKept, readKept, restoreKept } from '../queries/lastKnown'
import { readActs, shownLeaves } from './act'

// What the app opens on, before the server has answered anything (D-543, D-578).

/** What this device kept of the last time, where the app may open on it: for who is signed in, and not as another soldier. */
function keptFor({ lastKnown, auth, time, viewAs }: LogicPorts) {
  if (lastKnown === undefined || (viewAs?.current() ?? null) !== null) return null
  return readKept(lastKnown.kept, auth.current()?.auth_user_id ?? null, { build: lastKnown.build, now: time.now() })
}

/** Whether the app has something to open on with no connection (D-578). */
export function opensWithoutNetwork(ports: LogicPorts): boolean {
  return keptFor(ports) !== null
}

/**
 * The cache as the app opens (D-543): what this device kept of the last time, and over it what still waits to be sent
 * (D-579). Everything in it is asked again as a screen uses it.
 */
export function openingCache(ports: LogicPorts): { readonly client: QueryClient; readonly openedOn: Timestamp | null } {
  const client = createQueryClient()
  if (ports.connection !== undefined) holdKept(client)
  const record = keptFor(ports)
  if (record === null) return { client, openedOn: null }
  restoreKept(client, record, ports.time.now())
  for (const leave of shownLeaves(readActs(ports.outbox?.kept ?? [], record.user)).values()) showLeave(client, leave)
  return { client, openedOn: record.at }
}
