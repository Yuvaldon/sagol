import { LAST_KNOWN } from '@config'
import { Timestamp, type Organization, type Session, type TableName, type TimeSource } from '@contracts'
import { millisecondsUntil, todayIn } from '@domain'
import type { QueryClient, QueryKey } from '@tanstack/react-query'
import { z } from 'zod'
import { viewedSoldierOf } from '../session/viewed'
import { QUERY_KEYS } from './client'

// What a phone keeps of the last time (D-543): the answers the screens were drawn from, so the app opens on them and asks
// again beside them. Nothing here is believed: every kept answer is asked again as soon as a screen uses it, and the
// server decides every act.

/**
 * The lists the two screens are drawn from. Anything else is asked afresh: private details, notes to oneself, comments,
 * the history, requests to join, and who holds which permission never stay on a phone.
 */
const KEPT_TABLES: ReadonlySet<unknown> = new Set<TableName>([
  'organizations',
  'unit_levels',
  'units',
  'command_ranks',
  'soldiers',
  'unit_memberships',
  'seniority_overrides',
  'soldier_preferences',
  'tag_categories',
  'tags',
  'soldier_tags',
  'leave_type_groups',
  'leave_types',
  'leaves',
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
  entries: z.array(z.tuple([z.array(z.unknown()), z.unknown()])),
})
type KeptRecord = z.infer<typeof KeptRecord>

export interface KeepingContext {
  readonly build: string
  readonly now: ReturnType<TimeSource['now']>
}

function isKept(key: QueryKey): boolean {
  const [scope, table] = key
  if (scope === QUERY_KEYS.session[0] || scope === QUERY_KEYS.can[0]) return true
  return scope === QUERY_KEYS.organization[0] && KEPT_TABLES.has(table)
}

/** A row without the words people wrote about others: why another soldier is away, and the unit's own fields about them. */
function withoutWords(row: unknown, own: string): unknown {
  if (typeof row !== 'object' || row === null) return row
  const blank = {
    ...('reason' in row && 'soldier_id' in row && row.soldier_id !== own ? { reason: null } : {}),
    ...('properties' in row ? { properties: {} } : {}),
  }
  return { ...row, ...blank }
}

/** What to keep of the cache now; NULL when nothing may be kept: no one linked, or an administrator looks as another. */
export function keptOf(client: QueryClient, { build, now }: KeepingContext): KeptRecord | null {
  const session = client.getQueryData<Session>(QUERY_KEYS.session)
  if (session?.status !== 'linked' || viewedSoldierOf(session) !== null) return null
  const entries = client
    .getQueryCache()
    .getAll()
    .filter((query) => query.state.status === 'success' && query.state.data !== undefined && isKept(query.queryKey))
    .map((query): [unknown[], unknown] => {
      const data: unknown = query.state.data
      return [[...query.queryKey], Array.isArray(data) ? data.map((row) => withoutWords(row, session.soldier_id)) : data]
    })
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
  for (const [key, data] of record.entries) client.setQueryData(key, data)
  const timezone = client.getQueryData<Organization | null>(QUERY_KEYS.organization)?.timezone
  if (timezone !== undefined) {
    const today = todayIn(timezone, now)
    for (const [key, data] of record.entries) {
      if (key[0] === QUERY_KEYS.can[0] && key[1] !== today) client.setQueryData([key[0], today, ...key.slice(2)], data)
    }
  }
  void client.invalidateQueries({ refetchType: 'none' })
}
