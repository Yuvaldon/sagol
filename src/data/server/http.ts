import { SoldierId, type AuthIdentity, type PushKeyAnswer } from '@contracts'
import { REMOTE } from '@config'
import { GatewayReads, GatewayRequest, type GatewayResponse } from './gateway'
import { LiveOrigin } from './live'
import { AuthServerUnavailable } from './supabaseIdentity'
import { z } from 'zod'

// The gateway over HTTP (D-201): one POST per adapter call. The caller's identity comes from the
// bearer token alone; a request without one runs signed out, and a token that names no one is
// refused outright, so a stale session never acts as anyone. Browsers reach it cross-origin, so
// only the app's own origins get CORS headers.

export interface CommandHandlerDependencies {
  readonly gateway: (identity: AuthIdentity | null, body: unknown, origin: string | null, viewAs: SoldierId | null) => Promise<GatewayResponse>
  /** Several reads in one request (D-542). */
  readonly reads: (identity: AuthIdentity | null, reads: GatewayReads, viewAs: SoldierId | null) => Promise<readonly GatewayResponse[]>
  readonly verify: (token: string) => Promise<AuthIdentity | null>
  /**
   * Origins of the app's deployments (environment), e.g. `https://sagol.vercel.app`. An entry may
   * hold `*`, which stands for one or more of `a-z`, `0-9` and `-`, for preview deployments (D-209).
   */
  readonly origins: readonly string[]
  /** Where each call's line goes: the function's log (D-335). */
  readonly log: (line: string) => void
  /** The public half of the key pushes are signed with, told to any app that asks (D-574); NULL or none where none is sent. */
  readonly pushPublicKey?: string | null
  /** The hourly job knocked (D-572): whoever it was, what there is to do decides by itself whether it is time. */
  readonly onKnock?: () => void
  /** The job of the company's sheet knocked (D-600). */
  readonly onSheetKnock?: () => void
}

/** The body of a job's call: the hourly one's, or the sheet's. */
const Knock = z.strictObject({ kind: z.enum(['knock', 'sheet_knock']) })

/** One origin entry as a matcher: literal text, with each `*` matching inside one DNS label only. */
function originMatcher(entry: string): (origin: string) => boolean {
  if (!entry.includes('*')) return (origin) => origin === entry
  const escaped = entry.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const pattern = new RegExp(`^${escaped.join('[a-z0-9-]+')}$`)
  return (origin) => pattern.test(origin)
}

/** A request body above this many characters is refused before parsing (four arguments fit well under it). */
const MAX_BODY = 1_000_000
const ALLOWED_HEADERS = `authorization, content-type, apikey, x-client-info, ${REMOTE.originHeader}, ${REMOTE.viewAsHeader}`

/**
 * A call's log line (D-335): which method was called and what it answered, never its arguments or caller. When a
 * stored row failed the contracts, also its table and the issue paths, never the values (D-346).
 */
function callLine(body: unknown, { result, rejection }: GatewayResponse): string {
  const request = GatewayRequest.safeParse(body)
  const call = request.success ? `${request.data.kind}.${request.data.group}.${request.data.method}` : null
  const code = result.ok ? 'ok' : result.error.code
  return JSON.stringify(rejection === undefined ? { call, code } : { call, code, table: rejection.table, paths: rejection.paths })
}

const isUnserved = ({ result }: GatewayResponse): boolean => !result.ok && result.error.code === 'unavailable'

export function createCommandHandler({ gateway, reads, verify, origins, log, pushPublicKey = null, onKnock, onSheetKnock }: CommandHandlerDependencies) {
  const matchers = origins.map(originMatcher)
  return async function serve(request: Request): Promise<Response> {
    const origin = request.headers.get('origin')
    const cors: Record<string, string> =
      origin !== null && matchers.some((matches) => matches(origin))
        ? {
            'access-control-allow-origin': origin,
            'access-control-allow-methods': 'GET, POST, OPTIONS',
            'access-control-allow-headers': ALLOWED_HEADERS,
            vary: 'Origin',
          }
        : { vary: 'Origin' }
    const reply = (status: number, body?: unknown) =>
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: body === undefined ? cors : { ...cors, 'content-type': 'application/json' },
      })

    // The browser keeps the answer, so it asks once and not before every call (D-542).
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-max-age': String(REMOTE.preflightSeconds) } })
    if (request.method === 'GET') return reply(200, { push_public_key: pushPublicKey } satisfies PushKeyAnswer)
    if (request.method !== 'POST') return reply(405)

    let identity: AuthIdentity | null = null
    const authorization = request.headers.get('authorization')
    if (authorization !== null) {
      const token = /^Bearer (\S+)$/.exec(authorization)?.[1]
      if (token === undefined) return reply(401)
      try {
        identity = await verify(token)
      } catch (error) {
        if (error instanceof AuthServerUnavailable) return reply(503)
        throw error
      }
      if (identity === null) return reply(401)
    }

    // A soldier to look as that reads as none is refused: dropped, the call would run with the administrator's own powers (D-507).
    const asked = request.headers.get(REMOTE.viewAsHeader)
    const viewAs = asked === null ? null : SoldierId.safeParse(asked)
    if (viewAs !== null && !viewAs.success) return reply(400)

    const text = await request.text()
    if (text.length > MAX_BODY) return reply(413)
    let body: unknown
    try {
      body = JSON.parse(text)
    } catch {
      body = undefined
    }
    const knock = Knock.safeParse(body)
    if (knock.success) {
      if (knock.data.kind === 'knock') onKnock?.()
      else onSheetKnock?.()
      return reply(202)
    }
    const gathered = GatewayReads.safeParse(body)
    if (gathered.success) {
      const answers = await reads(identity, gathered.data, viewAs === null ? null : viewAs.data)
      for (const [index, answer] of answers.entries()) log(callLine(gathered.data.calls[index], answer))
      // With no database behind it nothing was served, and the phone is told so as of any server that is down (D-578).
      return reply(answers.every(isUnserved) ? 503 : 200, { results: answers.map(({ result }) => result) })
    }
    // The adapter's origin id only labels the call's announcement (D-348); a malformed one is dropped, not refused.
    const writer = LiveOrigin.safeParse(request.headers.get(REMOTE.originHeader))
    const answer = await gateway(identity, body, writer.success ? writer.data : null, viewAs === null ? null : viewAs.data)
    log(callLine(body, answer))
    return reply(isUnserved(answer) ? 503 : 200, { result: answer.result, changes: answer.changes })
  }
}
