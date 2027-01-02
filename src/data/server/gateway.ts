import { REMOTE } from '@config'
import { AuthIdentity, type DataChange, type Result, type SoldierId, type TimeSource, type Unsubscribe, type ViewAsSource } from '@contracts'
import { z } from 'zod'
import { createAdapterCore, type LocalDataAdapter } from '../local/core'
import { ownerEmailClaimant } from '../local/dependencies'
import { asResult, rowRejectionOf, type RowRejection } from '../local/failure'
import type { LocalChangeFeed } from '../local/changes'
import { resolveSession, viewedSoldier } from '../local/session'
import { announceChanges } from './live'
import { createPostgresStore, type SqlClient, type StoreCatalog } from './postgresStore'
import { recordViewedAct } from './viewedActs'

// The command gateway (D-201): the one server function. A request names one adapter method and
// its arguments; the gateway runs the adapter's own code (validation, policy, state checks, write)
// over the request's Postgres transaction, as the identity the caller's verified token names. The
// caller never chooses the actor, and every check runs on the server, so no path skips one.

const GROUP_KINDS = ['session', 'transfer', 'repositories', 'commands'] as const

/**
 * The methods of the adapter's single services a client may call; the session's `subscribe` stays on the client,
 * over the change feed.
 */
const SERVICE_METHODS = {
  session: ['current', 'onboardingState', 'can'],
  transfer: ['importBatch', 'exportOrganization'],
} as const satisfies { readonly [K in 'session' | 'transfer']: readonly (keyof LocalDataAdapter[K])[] }

export const GatewayRequest = z.strictObject({
  kind: z.enum(GROUP_KINDS),
  group: z.string().regex(/^[a-z_]+$/),
  method: z.string().regex(/^[a-zA-Z]+$/),
  args: z.array(z.unknown()).max(4),
})
export type GatewayRequest = z.infer<typeof GatewayRequest>

/**
 * Several reads in one request (D-542): what a screen asks as it appears. They share one transaction and what it read, so
 * who asks and what they may see are worked out from the database once, and every answer shows the same moment.
 */
export const GatewayReads = z.strictObject({
  kind: z.literal('reads'),
  calls: z
    .array(GatewayRequest.refine(({ kind }) => kind === 'repositories' || kind === 'session'))
    .min(1)
    .max(REMOTE.maxGathered),
})
export type GatewayReads = z.infer<typeof GatewayReads>

/** What a call answers: the method's result, and what it changed, for the caller's change feed. */
export interface GatewayResponse {
  readonly result: Result<unknown>
  readonly changes: readonly DataChange[]
  /** For the server's log only, never sent (D-346): the stored row the contracts rejected, behind an `internal`. */
  readonly rejection?: RowRejection
}

/** Runs `work` in one SERIALIZABLE transaction; a throw rolls it back. */
export type Transact = <T>(work: (client: SqlClient) => Promise<T>) => Promise<T>

export interface GatewayDependencies {
  readonly transact: Transact
  readonly catalog: StoreCatalog
  readonly time: TimeSource
  /** The server secret `BOOTSTRAP_OWNER_EMAIL`: the one identity that may claim an empty organization (D-005). */
  readonly bootstrapOwnerEmail: string
  /**
   * Runs after a call that answered ok has committed, outside the retry loop, with who made it and what it changed
   * (D-354). The function hands it to `waitUntil`; it must not throw, and nothing it does reaches the answer.
   */
  readonly afterCommit?: (call: { readonly identity: AuthIdentity; readonly viewAs: SoldierId | null; readonly changes: readonly DataChange[] }) => void
  /**
   * TRUE where an administrator may look at the app as another soldier (D-507): the function's `VIEW_AS` setting, given
   * on staging alone. Without it a call that names a soldier to look as is refused, so the default is the safe one.
   */
  readonly offersViewAs?: boolean
}

/** Tries of one request that keeps losing serialization races before it answers `unavailable`. */
const MAX_TRIES = 4

class RetryRequest extends Error {}

function collectingFeed(): LocalChangeFeed & { collected: DataChange[] } {
  const collected: DataChange[] = []
  return {
    collected,
    publish(changes) {
      collected.push(...changes)
    },
    subscribe: (): Unsubscribe => () => undefined,
  }
}

type Method = (...args: unknown[]) => Promise<Result<unknown>>

function methodOf(adapter: LocalDataAdapter, request: GatewayRequest): Method | null {
  if (request.kind === 'session' || request.kind === 'transfer') {
    const methods: readonly string[] = SERVICE_METHODS[request.kind]
    if (request.group !== request.kind || !methods.includes(request.method)) return null
    const service = adapter[request.kind] as unknown as Record<string, unknown>
    return service[request.method] as Method
  }
  const groups: Record<string, unknown> = adapter[request.kind]
  if (!Object.hasOwn(groups, request.group)) return null
  const group = groups[request.group] as Record<string, unknown>
  if (!Object.hasOwn(group, request.method)) return null
  const method = group[request.method]
  return typeof method === 'function' ? (method as Method) : null
}

/** Who asks, as the adapter reads it; NULL when the request may not be answered as anyone (D-507). */
function sourceOf(identity: AuthIdentity | null, viewAs: SoldierId | null, offersViewAs: boolean) {
  const silent = (): Unsubscribe => () => undefined
  const viewing: { readonly viewAs?: ViewAsSource } = offersViewAs ? { viewAs: { current: () => viewAs, subscribe: silent } } : {}
  return { identity: { current: () => identity, subscribe: silent }, ...viewing }
}

/** Runs `work` again while it loses serialization races; NULL when it cannot be answered. */
async function retrying<T>(work: () => Promise<T>): Promise<T | null> {
  for (let attempt = 1; attempt <= MAX_TRIES; attempt += 1) {
    try {
      return await work()
    } catch (error) {
      if (!(error instanceof RetryRequest) && !isSerializationFailure(error)) return null
    }
  }
  return null
}

const refused = (code: 'internal' | 'forbidden' | 'unavailable' | 'not_found'): GatewayResponse => ({ result: { ok: false, error: { code } }, changes: [] })

/**
 * The gathered reads (D-542), each answered by the adapter's own code as a request of its own would be, in the order they
 * were asked. The transaction is READ ONLY: a read that wrote would be refused by the database itself.
 */
export function createReadsGateway({ transact, catalog, time, bootstrapOwnerEmail, offersViewAs = false }: Omit<GatewayDependencies, 'afterCommit'>) {
  const claimant = ownerEmailClaimant(bootstrapOwnerEmail)
  return async function read(identity: AuthIdentity | null, { calls }: GatewayReads, viewAs: SoldierId | null = null): Promise<readonly GatewayResponse[]> {
    const all = (answer: GatewayResponse) => calls.map(() => answer)
    const verified = identity === null ? null : AuthIdentity.safeParse(identity)
    if (verified !== null && !verified.success) return all(refused('internal'))
    if (viewAs !== null && !offersViewAs) return all(refused('forbidden'))
    const source = sourceOf(verified === null ? null : verified.data, viewAs, offersViewAs)
    const answers = await retrying(() =>
      transact(async (client) => {
        await client.query('SET TRANSACTION READ ONLY', [])
        const store = createPostgresStore(client, catalog)
        const adapter = createAdapterCore({ database: store, time, changes: collectingFeed(), claimant, ...source })
        const answered = await Promise.all(
          calls.map(async (call): Promise<GatewayResponse> => {
            const method = methodOf(adapter, call)
            if (method === null) return refused('not_found')
            const result = await method(...call.args)
            const rejection = result.ok ? undefined : rowRejectionOf(result.error)
            return rejection === undefined ? { result, changes: [] } : { result, changes: [], rejection }
          }),
        )
        if (store.mustRetry()) throw new RetryRequest()
        return answered
      }),
    )
    return answers ?? all(refused('unavailable'))
  }
}

export function createCommandGateway({ transact, catalog, time, bootstrapOwnerEmail, afterCommit, offersViewAs = false }: GatewayDependencies) {
  const claimant = ownerEmailClaimant(bootstrapOwnerEmail)
  /**
   * `identity` comes from the verified token, never from the request body. `origin` names the calling adapter
   * in the announcement of what the call changed (D-348), so that adapter can skip its own write. `viewAs` is only
   * asked for: the session decides, on the stored state, whether the identity is an administrator (D-507).
   */
  return async function handle(
    identity: AuthIdentity | null,
    body: unknown,
    origin: string | null = null,
    viewAs: SoldierId | null = null,
  ): Promise<GatewayResponse> {
    const request = GatewayRequest.safeParse(body)
    if (!request.success) {
      return { result: { ok: false, error: { code: 'validation_failed', issues: [{ path: [], code: 'invalid_type' }] } }, changes: [] }
    }
    const verified = identity === null ? null : AuthIdentity.safeParse(identity)
    if (verified !== null && !verified.success) return { result: { ok: false, error: { code: 'internal' } }, changes: [] }
    const actor = verified === null ? null : verified.data
    if (viewAs !== null && !offersViewAs) return { result: { ok: false, error: { code: 'forbidden' } }, changes: [] }
    const source = sourceOf(actor, viewAs, offersViewAs)
    for (let attempt = 1; attempt <= MAX_TRIES; attempt += 1) {
      let response: GatewayResponse
      try {
        response = await transact(async (client): Promise<GatewayResponse> => {
          const store = createPostgresStore(client, catalog)
          const changes = collectingFeed()
          const adapter = createAdapterCore({ database: store, time, changes, claimant, ...source })
          const method = methodOf(adapter, request.data)
          if (method === null) return { result: { ok: false, error: { code: 'not_found' } }, changes: [] }
          // Who really acts is read before the write, which may change it (D-507); a call that cannot say it writes nothing.
          const viewed =
            viewAs !== null && request.data.kind !== 'repositories' && request.data.kind !== 'session'
              ? await asResult(() => resolveSession({ database: store, time, ...source }))
              : null
          if (viewed !== null && !viewed.ok) {
            if (store.mustRetry()) throw new RetryRequest()
            return { result: viewed, changes: [] }
          }
          const result = await method(...request.data.args)
          // The method answered `unavailable` for a lost race: run the whole request again.
          if (store.mustRetry()) throw new RetryRequest()
          if (!result.ok) {
            const rejection = rowRejectionOf(result.error)
            return rejection === undefined ? { result, changes: [] } : { result, changes: [], rejection }
          }
          if (viewed !== null && viewedSoldier(viewed.value) !== null && changes.collected.length > 0) {
            const { kind, group, method: name } = request.data
            await recordViewedAct(client, viewed.value, [kind, group, name].join('.'), changes.collected)
          }
          await announceChanges(
            client,
            { organizations: store.writtenOrganizations(), identities: store.writtenIdentities() },
            changes.collected,
            origin,
          )
          return { result, changes: changes.collected }
        })
      } catch (error) {
        if (!(error instanceof RetryRequest) && !isSerializationFailure(error)) {
          return { result: { ok: false, error: { code: 'unavailable' } }, changes: [] }
        }
        continue
      }
      // Committed: a push about it never delays or changes the answer (D-354).
      if (afterCommit !== undefined && actor !== null && response.result.ok && response.changes.length > 0) {
        try {
          afterCommit({ identity: actor, viewAs, changes: response.changes })
        } catch {
          // Best effort only.
        }
      }
      return response
    }
    return { result: { ok: false, error: { code: 'unavailable' } }, changes: [] }
  }
}

function isSerializationFailure(error: unknown): boolean {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
  return code === '40001' || code === '40P01'
}
