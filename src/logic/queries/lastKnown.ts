import { LAST_KNOWN } from '@config'
import { Timestamp, type Organization, type Session, type TableName, type TimeSource } from '@contracts'
import { instantAt, millisecondsUntil, todayIn } from '@domain'
import type { Query, QueryClient, QueryKey } from '@tanstack/react-query'
import { z } from 'zod'
import { viewedSoldierOf } from '../session/viewed'
import { QUERY_KEYS } from './client'
import { appErrorOf } from './results'

// What a phone keeps of the last time (D-543): the answers the screens were drawn from, so the app opens on them and asks
// again beside them. Nothing here is believed: every kept answer is asked again as soon as a screen uses it, and the
// server decides every act.

/**
 * What the two screens show, whole: with no connection its person sees on the phone everything they may see with one
 * (D-578). Left out are the messages, which are read once, the requests to join and who holds which permission: none of
 * them can be acted on without the server.
 */
const KEPT_TABLES: ReadonlySet<unknown> = new Set<TableName>([
  'organizations',
  'unit_levels',
  'units',
  'command_ranks',
  'soldiers',
  'soldier_private',
  'unit_memberships',
  'seniority_overrides',
  'soldier_preferences',
  'tag_categories',
  'tags',
  'soldier_tags',
  'leave_type_groups',
  'leave_types',
  'leaves',
  'leave_events',
  'leave_comments',
  'leave_notes',
  'deployments',
  'deployment_members',
  'availability_rules',
  'property_definitions',
])

const KeptRecord = z.object({
  build: z.string(),
  /** The signed-in user it was kept for. */
  user: z.string(),
  at: Timestamp,
  /** The key of each answer, what it was, and when it was given. */
  entries: z.array(z.tuple([z.array(z.unknown()), z.unknown(), z.number()])),
})
type KeptRecord = z.infer<typeof KeptRecord>

export interface KeepingContext {
  readonly build: string
  readonly now: ReturnType<TimeSource['now']>
}

/** An answer that stands: the last one, also where asking again found no connection. */
function stands({ state }: Query): boolean {
  return state.data !== undefined && (state.status === 'success' || appErrorOf(state.error).code === 'unavailable')
}

function isKept(key: QueryKey): boolean {
  const [scope, table] = key
  if (scope === QUERY_KEYS.session[0] || scope === QUERY_KEYS.can[0]) return true
  return scope === QUERY_KEYS.organization[0] && KEPT_TABLES.has(table)
}

/**
 * What may be needed with no connection is never let go of for not being on the screen (D-578): a list that was read an hour
 * ago is still the one to show when its screen is opened.
 */
export function holdKept(client: QueryClient): void {
  const scopes: readonly QueryKey[] = [QUERY_KEYS.session, QUERY_KEYS.can, ...[...KEPT_TABLES].map((table) => [QUERY_KEYS.organization[0], table])]
  for (const scope of scopes) client.setQueryDefaults(scope, { gcTime: Infinity })
}

/** What to keep of the cache now; NULL when nothing may be kept: no one linked, or an administrator looks as another. */
export function keptOf(client: QueryClient, { build, now }: KeepingContext): KeptRecord | null {
  const session = client.getQueryData<Session>(QUERY_KEYS.session)
  if (session?.status !== 'linked' || viewedSoldierOf(session) !== null) return null
  // An answer that was not asked again for so long says nothing of who is where, even in a record of today.
  const recent = (heardAt: number) => millisecondsUntil(instantAt(heardAt), now) < LAST_KNOWN.maxAgeMs
  const entries = client
    .getQueryCache()
    .getAll()
    .filter((query) => stands(query) && isKept(query.queryKey) && recent(query.state.dataUpdatedAt))
    .map((query): [unknown[], unknown, number] => [[...query.queryKey], query.state.data, query.state.dataUpdatedAt])
  return { build, user: session.identity.auth_user_id, at: now, entries }
}

/** Whether a record may be read: kept by this build, for who is signed in now, and not too long ago. */
export function readKept(raw: unknown, user: string | null, { build, now }: KeepingContext): KeptRecord | null {
  const record = KeptRecord.safeParse(raw)
  if (!record.success || user === null) return null
  const age = millisecondsUntil(record.data.at, now)
  return record.data.build === build && record.data.user === user && age >= 0 && age <= LAST_KNOWN.maxAgeMs ? record.data : null
}

/**
 * Puts what was kept in the cache, every answer marked to be asked again once a screen uses it. The hints of what the
 * actor may do are asked per day (D-107): yesterday's stand for today's until today's arrive.
 */
export function restoreKept(client: QueryClient, record: KeptRecord, now: KeepingContext['now']): void {
  for (const [key, data, updatedAt] of record.entries) client.setQueryData(key, data, { updatedAt })
  const timezone = client.getQueryData<Organization | null>(QUERY_KEYS.organization)?.timezone
  if (timezone !== undefined) {
    const today = todayIn(timezone, now)
    for (const [key, data, updatedAt] of record.entries) {
      if (key[0] === QUERY_KEYS.can[0] && key[1] !== today) client.setQueryData([key[0], today, ...key.slice(2)], data, { updatedAt })
    }
  }
  void client.invalidateQueries({ refetchType: 'none' })
}
