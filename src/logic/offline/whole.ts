import { LAST_KNOWN } from '@config'
import type { Organization, PermissionCheck, Session, Soldier, Timestamp } from '@contracts'
import { LEAVE_PERMISSIONS, millisecondsUntil, soldierTarget, todayIn } from '@domain'
import type { QueryClient } from '@tanstack/react-query'
import { leaveListKey } from '../leaves/cache'
import { hintsQuery } from '../permissions/hints'
import type { ConnectionPort, DataPort } from '../ports'
import { QUERY_KEYS } from '../queries/client'
import { unwrap } from '../queries/results'
import { EVERY_LEAVE, EVERY_SOLDIER } from './reads'

// What a phone reads beside the screens, to have it where there is no connection (D-578): every leave and every soldier's
// details its person may see, and what they may do about each soldier. Once the app has opened, and then again only after
// something changed and not often. The server answers them as it answers a screen: nothing comes that the person may not see.

const ON_A_SOLDIER = [
  { resource: 'soldier_private', action: 'view' },
  LEAVE_PERMISSIONS.view,
  LEAVE_PERMISSIONS.create,
  LEAVE_PERMISSIONS.approve,
  LEAVE_PERMISSIONS.update,
  LEAVE_PERMISSIONS.cancel,
] as const

export interface Whole {
  /** Reads what is missing or out of date, if it is time to. */
  readonly read: () => void
}

export function wholeReader({ data, client, connection, now }: { readonly data: DataPort; readonly client: QueryClient; readonly connection: ConnectionPort; readonly now: () => Timestamp }): Whole {
  let readAt: Timestamp | null = null
  const isCurrent = (queryKey: readonly unknown[]) => {
    const state = client.getQueryState(queryKey)
    return state?.data !== undefined && !state.isInvalidated
  }
  return {
    read() {
      const at = now()
      if (!connection.current() || client.getQueryData<Session>(QUERY_KEYS.session)?.status !== 'linked') return
      if (readAt !== null && millisecondsUntil(readAt, at) < LAST_KNOWN.rereadAfterMs) return
      const timezone = client.getQueryData<Organization | null>(QUERY_KEYS.organization)?.timezone
      const soldiers = client
        .getQueriesData<readonly Soldier[]>({ queryKey: QUERY_KEYS.soldiers })
        .flatMap(([key, rows]) => (key.length === QUERY_KEYS.soldiers.length + 1 && Array.isArray(rows) ? rows : []))
      // The screens come first: until they have what these are asked by, there is nothing to ask.
      if (timezone === undefined || soldiers.length === 0) return
      readAt = at
      const checks: PermissionCheck[] = [...new Set(soldiers.map(({ id }) => id))].flatMap((id) => ON_A_SOLDIER.map((permission) => ({ permission, target: soldierTarget(id) })))
      const wanted = [
        { queryKey: leaveListKey(EVERY_LEAVE), queryFn: () => unwrap(data.repositories.leaves.list(EVERY_LEAVE)) },
        { queryKey: [...QUERY_KEYS.soldierPrivate, EVERY_SOLDIER], queryFn: () => unwrap(data.repositories.soldier_private.list(EVERY_SOLDIER)) },
        hintsQuery(data, todayIn(timezone, at), checks),
      ]
      for (const query of wanted) {
        if (!isCurrent(query.queryKey)) void client.prefetchQuery<unknown>({ ...query, staleTime: 0 })
      }
    },
  }
}
