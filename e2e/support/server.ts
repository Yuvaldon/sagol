import { createServer, type Server } from 'node:http'
import type { Page } from '@playwright/test'
import { STORAGE_KEYS } from '../../src/config/storage/index.ts'
import { dictionary as he } from '../../src/i18n/he/dictionary.ts'

// The testing deploy's server, for a phone whose network comes and goes (D-578, D-579): the local adapter of another page,
// reached over HTTP as the function's own handler is. It answers as whoever is signed in on that page. Tests only.

const HOST = '127.0.0.1'
const PORT = 4180
/** Where the offline build looks for its server (`playwright.config.ts`). */
export const SERVER_URL = `http://${HOST}:${String(PORT)}`

interface Call {
  readonly kind: string
  readonly group: string
  readonly method: string
  readonly args: readonly unknown[]
}

interface Gathered {
  readonly kind: 'reads'
  readonly calls: readonly Call[]
}

interface Answer {
  readonly result: unknown
  readonly changes: readonly unknown[]
}

declare global {
  interface Window {
    answerCall: (call: Call) => Promise<Answer>
  }
}

/** Makes the page's own adapter answer calls. */
async function openAdapter(page: Page) {
  await page.evaluate(
    async ([group, type]) => {
      const source = '/src/data/local/browser.ts'
      const { createLocalDataAdapter, createLocalAuthProvider, browserIdentityStore } = await import(/* @vite-ignore */ source)
      const adapter = createLocalDataAdapter({
        identity: createLocalAuthProvider(browserIdentityStore()),
        time: { now: () => new Date().toISOString() },
        rotationLeave: { group, type },
      })
      Object.assign(window, {
        answerCall: async ({ kind, group: of, method, args }: Call): Promise<Answer> => {
          const changes: unknown[] = []
          const stop = adapter.changes.subscribe((change: unknown) => changes.push(...(Array.isArray(change) ? change : [change])))
          const target = kind === 'session' ? adapter.session : adapter[kind][of]
          const result = await target[method](...args)
          stop()
          return { result, changes }
        },
      })
    },
    [he.onboarding.rotationGroupName, he.onboarding.rotationTypeName] as const,
  )
}

export async function answerCall(page: Page, call: Call): Promise<Answer> {
  return page.evaluate((one) => window.answerCall(one), call)
}

/** As the function's handler does for a request with no token: it runs signed out. */
function answerNobody({ kind }: Call): Answer {
  return { result: kind === 'session' ? { ok: true, value: { status: 'signed_out' } } : { ok: false, error: { code: 'unauthenticated' } }, changes: [] }
}

/** Serves the calls of another origin from `page`, until the server it returns is closed. */
export async function serveFrom(page: Page): Promise<Server> {
  await openAdapter(page)
  const server = createServer((request, response) => {
    const headers = {
      'access-control-allow-origin': request.headers.origin ?? '*',
      'access-control-allow-headers': request.headers['access-control-request-headers'] ?? '*',
      'access-control-allow-methods': 'GET, POST',
      'content-type': 'application/json',
    }
    if (request.method === 'OPTIONS' || request.url?.startsWith('/functions/') !== true) {
      response.writeHead(request.method === 'OPTIONS' ? 204 : 200, headers)
      response.end(request.method === 'OPTIONS' ? undefined : '{}')
      return
    }
    const parts: Buffer[] = []
    request.on('data', (part: Buffer) => parts.push(part))
    request.on('end', () => {
      if (request.method === 'GET') {
        response.writeHead(404, headers).end('{}')
        return
      }
      const body: Call | Gathered = JSON.parse(Buffer.concat(parts).toString('utf8'))
      const answerOf = async (call: Call) => (request.headers.authorization === undefined ? answerNobody(call) : answerCall(page, call))
      const answer = 'calls' in body ? Promise.all(body.calls.map(answerOf)).then((all) => ({ results: all.map(({ result }) => result) })) : answerOf(body)
      answer.then(
        (value) => response.writeHead(200, headers).end(JSON.stringify(value)),
        () => response.writeHead(500, headers).end('{}'),
      )
    })
  })
  await new Promise<void>((done) => {
    server.listen(PORT, HOST, done)
  })
  return server
}

/** Whoever is signed in on `from`, signed in on `page` too as the auth client keeps it: a session of an hour. */
export async function signInAs(page: Page, from: Page) {
  const stored = await from.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.localIdentity)
  const { current, identities }: { readonly current: string; readonly identities: readonly { readonly auth_user_id: string; readonly email: string }[] } = JSON.parse(stored ?? '{}')
  const now = await from.evaluate(() => Date.now())
  const session = {
    access_token: 'token',
    refresh_token: 'refresh',
    token_type: 'bearer',
    expires_in: 3_600,
    expires_at: Math.floor(now / 1_000) + 3_600,
    user: {
      id: current,
      email: identities.find(({ auth_user_id }) => auth_user_id === current)?.email,
      email_confirmed_at: new Date(now).toISOString(),
      app_metadata: { provider: 'google' },
      user_metadata: {},
    },
  }
  await page.addInitScript(
    ([key, value]) => {
      if (sessionStorage.getItem('signed-in') !== null) return
      sessionStorage.setItem('signed-in', 'yes')
      localStorage.setItem(key, value)
    },
    [STORAGE_KEYS.googleSession, JSON.stringify(session)] as const,
  )
}
