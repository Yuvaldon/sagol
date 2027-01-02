import { REMOTE } from '@config'
import { AuthUserId, TABLE_SCHEMAS, type AuthIdentity, type DataChange, type Unsubscribe } from '@contracts'
import { describe, expect, it, vi } from 'vitest'
import { createRemoteDataAdapter } from './adapter'
import type { LiveListener } from './live'

// The transport of the remote adapter (D-204). The contract suite runs it end to end against the
// gateway (`remote.contract.dbtest.ts`); this file covers what the gateway never answers.

const BACKEND = 'https://backend.test'
const KEY = 'publishable-test-key'

interface Sent {
  readonly url: string
  readonly headers: Headers
  readonly body: unknown
}

let channels = 0
const nextChannel = () => {
  channels += 1
  return `remote-test-${String(channels)}`
}

/** A listener that hears nothing: these tests never open a socket. */
const silent: LiveListener = () => () => undefined

function adapterWith(answer: (sent: Sent) => Promise<Response>, token: string | null = 'token-1', listen: LiveListener = silent) {
  const sent: Sent[] = []
  const adapter = createRemoteDataAdapter(
    {
      url: BACKEND,
      apiKey: KEY,
      identity: { current: () => null, subscribe: (): Unsubscribe => () => undefined },
      accessToken: () => Promise.resolve(token),
      fetch: async (input, init) => {
        const request = new Request(input, init)
        const call = { url: request.url, headers: request.headers, body: (await request.json()) as unknown }
        sent.push(call)
        return answer(call)
      },
    },
    nextChannel(),
    listen,
  )
  return { adapter, sent }
}

const json = (body: unknown, status = 200) =>
  Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }))

const currentOrganization = (answer: () => Promise<Response>) =>
  adapterWith(answer).adapter.repositories.organizations.current()

describe('remote adapter transport (D-204)', () => {
  it('posts the call to the gateway with the key and the bearer token', async () => {
    const { adapter, sent } = adapterWith(() => json({ result: { ok: true, value: [] }, changes: [] }))
    expect(await adapter.repositories.units.list({ include_archived: false })).toEqual({ ok: true, value: [] })
    expect(sent).toHaveLength(1)
    // The function is asked to run beside its database (D-542).
    expect(sent[0]?.url).toBe(`${new URL(REMOTE.commandsPath, BACKEND).href}?${REMOTE.functionRegionParameter}=${REMOTE.functionRegion}`)
    expect(sent[0]?.headers.get('apikey')).toBe(KEY)
    expect(sent[0]?.headers.get('authorization')).toBe('Bearer token-1')
    expect(sent[0]?.body).toEqual({
      kind: 'repositories',
      group: 'units',
      method: 'list',
      args: [{ include_archived: false }],
    })
  })

  it('sends what is read together as one request, and answers each with its own (D-542)', async () => {
    const { adapter, sent } = adapterWith((call) => {
      const { calls } = call.body as { calls: { group: string }[] }
      return json({ results: calls.map(({ group }) => (group === 'roles' ? { ok: false, error: { code: 'forbidden' } } : { ok: true, value: [group] })) })
    })
    const answers = await Promise.all([
      adapter.repositories.units.list({ include_archived: false }),
      adapter.repositories.roles.list({ include_archived: false }),
      adapter.repositories.tags.list({ include_archived: false }),
    ])
    expect(answers).toEqual([
      { ok: true, value: ['units'] },
      { ok: false, error: { code: 'forbidden' } },
      { ok: true, value: ['tags'] },
    ])
    expect(sent).toHaveLength(1)
    expect(sent[0]?.body).toMatchObject({ kind: 'reads', calls: [{ group: 'units' }, { group: 'roles' }, { group: 'tags' }] })
  })

  it('fails every read of a request the server did not answer, and one it left without an answer', async () => {
    const both = (answer: () => Promise<Response>) => {
      const { adapter } = adapterWith(answer)
      return Promise.all([adapter.repositories.units.list({ include_archived: false }), adapter.repositories.tags.list({ include_archived: false })])
    }
    const failure = (code: string) => ({ ok: false, error: { code } })
    expect(await both(() => json(null, 503))).toEqual([failure('unavailable'), failure('unavailable')])
    expect(await both(() => json({ results: [{ ok: true, value: [] }] }))).toEqual([{ ok: true, value: [] }, failure('internal')])
    expect(await both(() => json({ nonsense: true }))).toEqual([failure('internal'), failure('internal')])
  })

  it('never holds a command back, or sends it with the reads beside it', async () => {
    const { adapter, sent } = adapterWith(() => json({ result: { ok: true, value: {} }, changes: [] }))
    const read = adapter.repositories.units.list({ include_archived: false })
    const write = adapter.commands.units.archive({ id: 'u-1', expected_version: 1 } as never)
    await Promise.all([read, write])
    expect(sent.map((call) => (call.body as { kind: string }).kind)).toEqual(['commands', 'repositories'])
  })

  it('sends an import as one call of the transfer service', async () => {
    const { adapter, sent } = adapterWith(() => json({ result: { ok: true, value: null }, changes: [] }))
    await adapter.transfer.importBatch({ dry_run: true, operations: [] })
    expect(sent.map((call) => call.body)).toEqual([
      { kind: 'transfer', group: 'transfer', method: 'importBatch', args: [{ dry_run: true, operations: [] }] },
    ])
  })

  it('sends no authorization header when no one is signed in', async () => {
    const signedOut = { result: { ok: true, value: { status: 'signed_out' } }, changes: [] }
    const { adapter, sent } = adapterWith(() => json(signedOut), null)
    expect(await adapter.session.current()).toEqual({ ok: true, value: { status: 'signed_out' } })
    expect(sent[0]?.headers.has('authorization')).toBe(false)
    expect(sent[0]?.body).toEqual({ kind: 'session', group: 'session', method: 'current', args: [] })
  })

  it('answers a refused token as unauthenticated, and a failure to answer as unavailable', async () => {
    expect(await currentOrganization(() => json(null, 401))).toEqual({ ok: false, error: { code: 'unauthenticated' } })
    expect(await currentOrganization(() => json(null, 503))).toEqual({ ok: false, error: { code: 'unavailable' } })
    expect(await currentOrganization(() => Promise.reject(new TypeError('offline')))).toEqual({
      ok: false,
      error: { code: 'unavailable' },
    })
    expect(await currentOrganization(() => Promise.resolve(new Response('not json')))).toEqual({
      ok: false,
      error: { code: 'unavailable' },
    })
  })

  it('refuses a rejected request and an answer of the wrong shape as internal', async () => {
    expect(await currentOrganization(() => json(null, 400))).toEqual({ ok: false, error: { code: 'internal' } })
    const nonsense = { result: { ok: false, error: { code: 'nonsense' } }, changes: [] }
    expect(await currentOrganization(() => json(nonsense))).toEqual({ ok: false, error: { code: 'internal' } })
  })

  it('publishes what the answer changed to the change feed', async () => {
    const changes: DataChange[] = [{ table: 'units', ids: ['u-1'] }]
    const { adapter } = adapterWith(() => json({ result: { ok: true, value: {} }, changes }))
    const heard = new Promise<readonly DataChange[]>((resolve) => {
      const stop = adapter.changes.subscribe((rows) => {
        stop()
        resolve(rows)
      })
    })
    await adapter.commands.units.archive({ id: 'u-1', expected_version: 1 } as never)
    expect(await heard).toEqual(changes)
  })

  it('reads the session again when the identity changes', async () => {
    const identity: AuthIdentity = {
      auth_user_id: AuthUserId.parse(crypto.randomUUID()),
      provider: 'google',
      email: 'dana@example.com',
      email_verified: true,
      display_name: null,
    }
    const listeners = new Set<(identity: AuthIdentity | null) => void>()
    const unlinked = { result: { ok: true, value: { status: 'unlinked', identity } }, changes: [] }
    const adapter = createRemoteDataAdapter(
      {
        url: BACKEND,
        apiKey: KEY,
        identity: {
          current: () => identity,
          subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
          },
        },
        accessToken: () => Promise.resolve('token-1'),
        fetch: () => json(unlinked),
      },
      nextChannel(),
      silent,
    )
    const session = new Promise((resolve) => adapter.session.subscribe(resolve))
    for (const listener of [...listeners]) listener(identity)
    expect(await session).toEqual({ status: 'unlinked', identity })
  })
})

describe('live changes (D-348)', () => {
  const identity: AuthIdentity = {
    auth_user_id: AuthUserId.parse(crypto.randomUUID()),
    provider: 'google',
    email: 'dana@example.com',
    email_verified: true,
    display_name: null,
  }
  const organization = crypto.randomUUID()
  const linked = { status: 'linked', identity, soldier_id: crypto.randomUUID(), organization_id: organization }

  /** A fake Realtime: records each topic listened to, and lets the test announce on it. */
  function fakeRealtime() {
    const topics: { topic: string; stopped: boolean; message: (payload: unknown) => void; resume: () => void }[] = []
    const listen: LiveListener = (topic, message, resume) => {
      const entry = { topic, stopped: false, message, resume }
      topics.push(entry)
      return () => {
        entry.stopped = true
      }
    }
    return { topics, listen }
  }

  function sessionAdapter(sessions: unknown[]) {
    const realtime = fakeRealtime()
    const { adapter, sent } = adapterWith(
      () => json({ result: { ok: true, value: sessions.shift() }, changes: [] }),
      'token-1',
      realtime.listen,
    )
    return { adapter, sent, realtime }
  }

  const heardBy = (adapter: ReturnType<typeof adapterWith>['adapter']) => {
    const heard: (readonly DataChange[])[] = []
    adapter.changes.subscribe((changes) => heard.push(changes))
    return heard
  }

  it('names the adapter in every call with one origin id', async () => {
    const { adapter, sent } = adapterWith(() => json({ result: { ok: true, value: [] }, changes: [] }))
    await adapter.repositories.units.list({ include_archived: false })
    await adapter.repositories.units.list({ include_archived: false })
    const origins = sent.map((call) => call.headers.get(REMOTE.originHeader))
    expect(origins[0]).toMatch(/^[0-9a-f-]{36}$/)
    expect(origins[1]).toBe(origins[0])
  })

  it('listens on the linked organization, and stops when the session is no longer linked', async () => {
    const { adapter, realtime } = sessionAdapter([linked, linked, { status: 'signed_out' }])
    await adapter.session.current()
    await adapter.session.current()
    expect(realtime.topics.map((entry) => entry.topic)).toEqual([organization])
    expect(realtime.topics[0]?.stopped).toBe(false)
    await adapter.session.current()
    expect(realtime.topics[0]?.stopped).toBe(true)
    expect(realtime.topics).toHaveLength(1)
  })

  it('listens on its own topic while unlinked, where its link request is answered, then on the organization (D-437)', async () => {
    const { adapter, realtime } = sessionAdapter([{ status: 'unlinked', identity }, linked])
    await adapter.session.current()
    expect(realtime.topics.map((entry) => entry.topic)).toEqual([`${REMOTE.identityTopicPrefix}${identity.auth_user_id}`])
    const heard = heardBy(adapter)
    realtime.topics[0]?.message({ origin: crypto.randomUUID(), tables: ['account_link_requests', 'soldier_accounts'] })
    await vi.waitFor(() => {
      expect(heard[0]?.map((change) => change.table)).toEqual(['account_link_requests', 'soldier_accounts'])
    })
    await adapter.session.current()
    expect(realtime.topics[0]?.stopped).toBe(true)
    expect(realtime.topics[1]?.topic).toBe(organization)
  })

  it('publishes the tables another device changed, and skips its own writes and malformed messages', async () => {
    const { adapter, sent, realtime } = sessionAdapter([linked])
    await adapter.session.current()
    const own = sent[0]?.headers.get(REMOTE.originHeader)
    const heard = heardBy(adapter)
    const entry = realtime.topics[0]
    entry?.message({ origin: own, tables: ['units'] })
    entry?.message({ origin: null, tables: ['not_a_table'] })
    entry?.message('units')
    entry?.message({ origin: crypto.randomUUID(), tables: ['units', 'soldiers'] })
    // A BroadcastChannel delivers in a later task, at no set time: wait for the one change heard.
    await vi.waitFor(() => {
      expect(heard).toEqual([
        [
          { table: 'units', ids: [] },
          { table: 'soldiers', ids: [] },
        ],
      ])
    })
  })

  it('reads every table again after the channel joins again, since announcements may have been missed', async () => {
    const { adapter, realtime } = sessionAdapter([linked])
    await adapter.session.current()
    const heard = heardBy(adapter)
    realtime.topics[0]?.resume()
    await vi.waitFor(() => {
      expect(heard[0]?.map((change) => change.table).sort()).toEqual(Object.keys(TABLE_SCHEMAS).sort())
    })
  })
})
