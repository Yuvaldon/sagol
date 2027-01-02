import { LeaveQuery, type Leave, type PermissionCheck, type Result, type SoldierPrivate, type SoldierScopedQuery, type UnitMembership } from '@contracts'
import type { QueryClient } from '@tanstack/react-query'
import { leaveListKey, listHolds } from '../leaves/cache'
import { hintKey, type Hints } from '../permissions/hints'
import type { ConnectionPort, DataPort } from '../ports'
import { QUERY_KEYS } from '../queries/client'
import { shownLeaves, withWaiting, type WaitingAct } from './act'

// What the screens read while there is no connection (D-578). A phone holds every leave and every soldier's details its
// person may see, read whole beside the screens' own lists; a list nobody opened yet is then taken from them. With a
// connection the server's answer stands, and over it only what still waits to be sent (D-579).

/** Every leave the actor may see, of any dates and status. */
export const EVERY_LEAVE: LeaveQuery = { ids: null, window: null, soldier_ids: null, statuses: null }
/** The private details of every soldier the actor may read them of. */
export const EVERY_SOLDIER: SoldierScopedQuery = { soldier_ids: null }

/** The hints as they were last answered, whatever list they were asked in; NULL when none was. */
function knownHints(client: QueryClient, checks: readonly PermissionCheck[]): boolean[] | null {
  const held = client.getQueriesData<Hints>({ queryKey: QUERY_KEYS.can }).flatMap(([, answers]) => (answers === undefined ? [] : [answers]))
  if (held.length === 0) return null
  return checks.map((check) => held.some((answers) => answers[hintKey(check)] === true))
}

export interface OfflineReads {
  readonly data: DataPort
  readonly client: QueryClient
  readonly connection: ConnectionPort
  readonly acts: () => readonly WaitingAct[]
}

/** The data port as the screens use it: the same calls, answered from the phone where the server can't be reached. */
export function readsWithoutNetwork({ data, client, connection, acts }: OfflineReads): DataPort {
  const { repositories, session } = data
  /** The server's answer, or what the phone knows when the call could not reach it. */
  const orKnown = async <T>(asked: Promise<Result<T>>, known: () => T | null | undefined): Promise<Result<T>> => {
    const result = await asked
    if (result.ok || result.error.code !== 'unavailable' || connection.current()) return result
    const value = known() ?? null
    return value === null ? result : { ok: true, value }
  }
  const everyLeave = () => client.getQueryData<readonly Leave[]>(leaveListKey(EVERY_LEAVE))
  const answeredAt = (query: LeaveQuery) => client.getQueryState(leaveListKey(query))?.dataUpdatedAt ?? 0

  return {
    ...data,
    session: {
      current: () => session.current(),
      onboardingState: () => session.onboardingState(),
      subscribe: (listener) => session.subscribe(listener),
      can: (checks) => orKnown(session.can(checks), () => knownHints(client, checks)),
    },
    repositories: {
      ...repositories,
      leaves: {
        async list(query) {
          const result = await orKnown(repositories.leaves.list(query), () => {
            // The list itself, or every leave where they were read after it.
            const own = client.getQueryData<readonly Leave[]>(leaveListKey(query))
            const every = everyLeave()
            return every !== undefined && (own === undefined || answeredAt(EVERY_LEAVE) > answeredAt(query)) ? every.filter((leave) => listHolds(query, leave)) : own && [...own]
          })
          return result.ok ? { ok: true, value: withWaiting(result.value, query, acts()) } : result
        },
        async get(id) {
          const shown = shownLeaves(acts()).get(id)
          if (shown !== undefined) return { ok: true, value: shown }
          return orKnown(repositories.leaves.get(id), () => everyLeave()?.find((leave) => leave.id === id))
        },
      },
      soldier_private: {
        ...repositories.soldier_private,
        list: (query) =>
          orKnown(repositories.soldier_private.list(query), () =>
            client
              .getQueryData<readonly SoldierPrivate[]>([...QUERY_KEYS.soldierPrivate, EVERY_SOLDIER])
              ?.filter((row) => query.soldier_ids === null || query.soldier_ids.includes(row.soldier_id)),
          ),
      },
      unit_memberships: {
        ...repositories.unit_memberships,
        list: (query) =>
          orKnown(repositories.unit_memberships.list(query), () => {
            const own = client.getQueryData<readonly UnitMembership[]>([...QUERY_KEYS.unitMemberships, query])
            return own === undefined ? null : [...own]
          }),
      },
      // The number the day report is read at: nothing is confirmed by it without the server.
      change_counters: { ...repositories.change_counters, current: () => orKnown(repositories.change_counters.current(), () => 0) },
    },
  }
}
