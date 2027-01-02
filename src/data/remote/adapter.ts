import { CHANGE_FEED_CHANNEL, REMOTE } from '@config'
import {
  AppError,
  TABLE_SCHEMAS,
  type DataChange,
  type IdentitySource,
  type Result,
  type Session,
  type TableName,
  type Unsubscribe,
  type ViewAsSource,
} from '@contracts'
import { z } from 'zod'
import { createChangeFeed } from '../local/changes'
import type { LocalDataAdapter } from '../local/core'
import { LiveMessage, identityTopic } from '../server/live'
import { realtimeListener, type LiveListener } from './live'

// The remote adapter (D-204): every call is one POST to the command gateway (D-201), which runs
// the same adapter core on the server. Nothing is decided here: the server derives the actor from
// the access token and answers every check. The client only carries the call and the answer, and
// publishes what the answer says changed to its change feed, which also reaches the other tabs.
// Writes made on other devices arrive as live announcements of the tables they changed (D-348),
// which go to the same feed, so the screens read those tables again.

/** The adapter's groups and methods are the local adapter's (D-076): what exists on one exists on the other. */
export type RemoteDataAdapter = LocalDataAdapter

export interface RemoteAdapterDependencies {
  /** The backend URL, e.g. `https://<ref>.supabase.co`. */
  readonly url: string
  /** The backend's publishable key, which its gateway asks of every caller. */
  readonly apiKey: string
  readonly identity: IdentitySource
  /** The signed-in identity's current access token, from the auth provider's client (OI-020). */
  readonly accessToken: () => Promise<string | null>
  readonly fetch: typeof fetch
  /** Whom an administrator looks at the app as (D-507); absent on a deploy that does not offer it. */
  readonly viewAs?: ViewAsSource
}

const GatewayAnswer = z.object({
  result: z.discriminatedUnion('ok', [
    z.object({ ok: z.literal(true), value: z.unknown() }),
    z.object({ ok: z.literal(false), error: AppError }),
  ]),
  changes: z.array(
    z.object({
      table: z.string().refine((table) => Object.hasOwn(TABLE_SCHEMAS, table)),
      ids: z.array(z.string()),
    }),
  ),
})

const GatheredAnswer = z.object({ results: z.array(GatewayAnswer.shape.result) })

const failed = (code: 'unavailable' | 'unauthenticated' | 'internal'): Result<never> => ({ ok: false, error: { code } })

/** Every method of every group, so a group cannot exist on one adapter and be missing on the other. */
type MethodTable<T> = { readonly [G in keyof T]-?: { readonly [M in keyof T[G]]-?: true } }

const REFERENCE = { get: true, list: true } as const
const LIST = { list: true } as const
const EDIT = { create: true, update: true, archive: true } as const
const SORTED_EDIT = { ...EDIT, reorder: true } as const
/** Reference tables whose archived rows come back (D-371). */
const RESTORABLE = { ...EDIT, restore: true } as const
const SORTED_RESTORABLE = { ...SORTED_EDIT, restore: true } as const

const REPOSITORY_METHODS = {
  organizations: { current: true },
  unit_levels: REFERENCE,
  units: REFERENCE,
  command_ranks: REFERENCE,
  soldiers: { ...REFERENCE, presentWithMe: true },
  soldier_private: REFERENCE,
  unit_memberships: REFERENCE,
  soldier_preferences: { mine: true },
  account_link_requests: { ...REFERENCE, candidates: true, assessment: true },
  soldier_accounts: REFERENCE,
  roles: REFERENCE,
  role_permissions: LIST,
  rank_role_bindings: REFERENCE,
  access_grants: REFERENCE,
  tag_categories: REFERENCE,
  tags: REFERENCE,
  soldier_tags: LIST,
  leave_type_groups: REFERENCE,
  leave_types: REFERENCE,
  leaves: REFERENCE,
  leave_events: { ...LIST, feed: true },
  leave_comments: { ...REFERENCE, feed: true },
  leave_notes: { mine: true },
  announcements: { unread: true, sent: true },
  sheet: { overview: true },
  availability_rules: REFERENCE,
  property_definitions: REFERENCE,
  seniority_overrides: REFERENCE,
  leave_batches: REFERENCE,
  deployments: REFERENCE,
  deployment_members: LIST,
  report_confirmations: { ...LIST, confirmable: true, sections: true },
  change_counters: { current: true },
} as const satisfies MethodTable<RemoteDataAdapter['repositories']>

const COMMAND_METHODS = {
  organizations: { bootstrapOwner: true, update: true },
  accounts: { requestLink: true, cancelLinkRequest: true, reviewLink: true, revokeLink: true, updateMyPreferences: true },
  unit_levels: SORTED_RESTORABLE,
  units: { ...SORTED_RESTORABLE, move: true },
  command_ranks: RESTORABLE,
  soldiers: { ...RESTORABLE, updatePrivate: true, setTags: true, changeMembership: true },
  roles: EDIT,
  rank_role_bindings: EDIT,
  access_grants: { grant: true, revoke: true, assign: true, setActive: true },
  tag_categories: SORTED_RESTORABLE,
  tags: SORTED_RESTORABLE,
  leave_type_groups: SORTED_RESTORABLE,
  leave_types: SORTED_RESTORABLE,
  leaves: { create: true, update: true, transition: true, askChange: true, answerChange: true, createBatch: true, createMany: true, createForSoldiers: true, duplicate: true },
  leave_comments: { add: true, edit: true, archive: true },
  leave_notes: { save: true },
  announcements: { send: true, read: true, takeBack: true },
  sheet: { link: true, match: true, setActive: true, overrule: true },
  availability_rules: RESTORABLE,
  property_definitions: SORTED_RESTORABLE,
  seniority_overrides: { create: true, revoke: true },
  deployments: { ...EDIT, setMembers: true, close: true, reopen: true },
  day_reports: { confirm: true },
  notifications: { subscribe: true, unsubscribe: true },
} as const satisfies MethodTable<RemoteDataAdapter['commands']>

type Call = (kind: string, group: string, method: string, args: readonly unknown[]) => Promise<Result<unknown>>

function groupsOf<T>(kind: string, table: Readonly<Record<string, Readonly<Record<string, true>>>>, call: Call): T {
  const groups = Object.entries(table).map(([group, methods]) => [
    group,
    Object.fromEntries(Object.keys(methods).map((method) => [method, (...args: unknown[]) => call(kind, group, method, args)])),
  ])
  return Object.fromEntries(groups) as T
}

interface Request {
  readonly kind: string
  readonly group: string
  readonly method: string
  readonly args: readonly unknown[]
}

/** A read that waits to travel with the others asked beside it (D-542). */
interface WaitingRead {
  readonly request: Request
  readonly viewed: string | null
  readonly answer: (result: Result<unknown>) => void
}

/** The waiting reads as requests: those of one soldier looked at as together, no more than a request holds. */
function gatherings(waiting: readonly WaitingRead[]): WaitingRead[][] {
  const gathered: WaitingRead[][] = []
  for (const read of waiting) {
    const open = gathered.findLast((reads) => reads[0]?.viewed === read.viewed)
    if (open !== undefined && open.length < REMOTE.maxGathered) open.push(read)
    else gathered.push([read])
  }
  return gathered
}

const ALL_TABLES = Object.keys(TABLE_SCHEMAS) as TableName[]

export function createRemoteDataAdapter(
  { url, apiKey, identity, accessToken, fetch, viewAs }: RemoteAdapterDependencies,
  channel: string = CHANGE_FEED_CHANNEL,
  listen: LiveListener = realtimeListener({ url, apiKey, accessToken: () => accessToken().catch(() => null) }),
): RemoteDataAdapter {
  const changes = createChangeFeed(channel)
  const endpoint = new URL(REMOTE.commandsPath, url)
  endpoint.searchParams.set(REMOTE.functionRegionParameter, REMOTE.functionRegion)
  /** Names this adapter in the announcements of its own writes, which it has already published. */
  const origin = crypto.randomUUID()
  const publishTables = (tables: readonly TableName[]) => changes.publish(tables.map((table) => ({ table, ids: [] })))

  // The live topic follows the latest session answer: the linked organization's; a signed-in identity with no live
  // account hears its own topic, where the answer to its link request arrives (D-437); signed out, none.
  let topic: string | null = null
  let stopListening: Unsubscribe = () => undefined
  function follow(session: Session): void {
    const next =
      session.status === 'linked'
        ? session.organization_id
        : session.status === 'unlinked'
          ? identityTopic(session.identity.auth_user_id)
          : null
    if (next === topic) return
    stopListening()
    stopListening = () => undefined
    topic = next
    if (next === null) return
    stopListening = listen(
      next,
      (payload) => {
        const message = LiveMessage.safeParse(payload)
        if (message.success && message.data.origin !== origin) publishTables(message.data.tables)
      },
      () => publishTables(ALL_TABLES),
    )
  }

  /** One POST; the body the server answered, or the failure every call it carried answers with. */
  async function post(body: unknown, viewed: string | null): Promise<{ readonly body: unknown } | { readonly failure: Result<never> }> {
    let response: Response
    try {
      const token = await accessToken()
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          apikey: apiKey,
          [REMOTE.originHeader]: origin,
          ...(token === null ? {} : { authorization: `Bearer ${token}` }),
          ...(viewed === null ? {} : { [REMOTE.viewAsHeader]: viewed }),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(REMOTE.requestTimeoutMs),
      })
    } catch {
      return { failure: failed('unavailable') }
    }
    // The server refused the token: it names no one, so the caller acts as no one.
    if (response.status === 401) return { failure: failed('unauthenticated') }
    // Too many calls at once is no answer to this one either: it is asked again later.
    if (response.status >= 500 || response.status === 429) return { failure: failed('unavailable') }
    if (!response.ok) return { failure: failed('internal') }
    try {
      return { body: await response.json() }
    } catch {
      return { failure: failed('unavailable') }
    }
  }

  async function send(request: Request, viewed: string | null): Promise<Result<unknown>> {
    const sent = await post(request, viewed)
    if ('failure' in sent) return sent.failure
    const answer = GatewayAnswer.safeParse(sent.body)
    if (!answer.success) return failed('internal')
    const changed = answer.data.changes.map((change): DataChange => ({ table: change.table as TableName, ids: change.ids }))
    if (changed.length > 0) changes.publish(changed)
    return answer.data.result
  }

  /** What a screen asks as it appears travels together (D-542); a read alone is a call like any other. */
  async function sendReads(reads: readonly WaitingRead[]): Promise<void> {
    const [first] = reads
    if (first === undefined) return
    if (reads.length === 1) {
      first.answer(await send(first.request, first.viewed))
      return
    }
    const sent = await post({ kind: 'reads', calls: reads.map(({ request }) => request) }, first.viewed)
    const answer = 'failure' in sent ? null : GatheredAnswer.safeParse(sent.body)
    for (const [index, read] of reads.entries()) {
      read.answer('failure' in sent ? sent.failure : ((answer?.success === true ? answer.data.results[index] : undefined) ?? failed('internal')))
    }
  }

  let waiting: WaitingRead[] = []
  function gather(request: Request, viewed: string | null): Promise<Result<unknown>> {
    return new Promise((answer) => {
      waiting.push({ request, viewed, answer })
      if (waiting.length > 1) return
      setTimeout(() => {
        const reads = waiting
        waiting = []
        for (const together of gatherings(reads)) void sendReads(together)
      }, REMOTE.gatherMs)
    })
  }

  const call: Call = (kind, group, method, args) => {
    // Read with the call, before anything waits: a call belongs to whom the screen showed when it was made.
    const viewed = viewAs?.current() ?? null
    const request = { kind, group, method, args }
    return kind === 'repositories' || kind === 'session' ? gather(request, viewed) : send(request, viewed)
  }

  const current = async () => {
    const result = (await call('session', 'session', 'current', [])) as Result<Session>
    if (result.ok) follow(result.value)
    return result
  }

  return {
    session: {
      current,
      onboardingState: () => call('session', 'session', 'onboardingState', []) as never,
      can: (checks) => call('session', 'session', 'can', [checks]) as never,
      // The session follows the identity and the soldier accounts, as on the local adapter.
      subscribe(listener: (session: Session) => void): Unsubscribe {
        let latest = 0
        const emit = () => {
          latest += 1
          const mine = latest
          void current().then((result) => {
            if (mine === latest && result.ok) listener(result.value)
          })
        }
        const stopIdentity = identity.subscribe(emit)
        const stopViewing = viewAs?.subscribe(emit)
        const stopChanges = changes.subscribe((rows) => {
          if (rows.some((change) => change.table === 'soldier_accounts')) emit()
        })
        return () => {
          latest += 1
          stopIdentity()
          stopViewing?.()
          stopChanges()
        }
      },
    },
    // A batch is one request: the server runs it in that request's transaction (D-201).
    transfer: {
      importBatch: (raw) => call('transfer', 'transfer', 'importBatch', [raw]) as never,
      exportOrganization: () => call('transfer', 'transfer', 'exportOrganization', []) as never,
    },
    repositories: groupsOf('repositories', REPOSITORY_METHODS, call),
    commands: groupsOf('commands', COMMAND_METHODS, call),
    changes,
  }
}
