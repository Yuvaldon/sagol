import { AuthUserId, SoldierId, SoldierPreferences, TABLE_SCHEMAS, type AuthIdentity, type Unsubscribe } from '@contracts'
import postgres from 'postgres'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { CONTRACT_NOW, CONTRACT_OWNER_EMAIL, bootstrapInput, describeAdapterContract, type ContractAdapter, type ContractHarness, type HarnessOptions } from '../contract-tests/suite'
import { viewAsOver } from '../device/viewAs'
import { createRemoteDataAdapter } from './adapter'
import { createCommandGateway, createReadsGateway, type GatewayDependencies, type GatewayRequest } from '../server/gateway'
import { createCommandHandler } from '../server/http'
import { CATALOG_QUERY, catalogOf, createPostgresStore, primaryKeyOf, type SqlClient, type StoreCatalog } from '../server/postgresStore'

// The remote adapter against the shared contract suite (D-201, D-204): every call goes through the
// adapter's HTTP transport into the function's own handler and gateway, over the migrated schema.
// It runs under `npm run test:db`, which rebuilds a local database from `supabase/migrations` first.

const url = import.meta.env.DATABASE_URL as string | undefined
if (url === undefined || url === '') throw new Error('test:db needs DATABASE_URL')

const sql = postgres(url, { max: 4, onnotice: () => undefined, connection: { TimeZone: 'UTC' } })
let catalog: StoreCatalog

function clientOf(connection: postgres.Sql | postgres.TransactionSql): SqlClient {
  return { query: (text, params) => connection.unsafe(text, params) }
}

beforeAll(async () => {
  catalog = catalogOf(await sql.unsafe(CATALOG_QUERY))
})

afterAll(async () => {
  await sql.end()
})

/** The fetch of a browser, answered in process by the function's own HTTP handler. */
function handlerFetch({ offersViewAs, sheetId }: HarnessOptions): { fetch: typeof fetch; tokenOf(identity: AuthIdentity): string } {
  const tokens = new Map<string, AuthIdentity>()
  const settings: GatewayDependencies = {
    transact: (work) => sql.begin('isolation level serializable', (tx) => work(clientOf(tx))) as never,
    catalog,
    time: { now: () => CONTRACT_NOW },
    bootstrapOwnerEmail: CONTRACT_OWNER_EMAIL,
    offersViewAs,
    ...(sheetId === undefined ? {} : { sheet: { sheet_id: sheetId } }),
  }
  const serve = createCommandHandler({
    gateway: createCommandGateway(settings),
    reads: createReadsGateway(settings),
    verify: (token) => Promise.resolve(tokens.get(token) ?? null),
    origins: [],
    log: () => undefined,
  })
  return {
    fetch: (input, init) => serve(new Request(input, init)),
    tokenOf(identity) {
      const token = `token-${identity.auth_user_id}`
      tokens.set(token, identity)
      return token
    },
  }
}

let harnesses = 0

const newSoldier = {
  first_name: 'Yael',
  last_name: 'Bar',
  nickname: null,
  command_rank_id: null,
  status: 'active',
  properties: {},
  private: null,
  membership: null,
} as const

/** No web storage under Node: the choice lasts as long as the harness, which is all a test needs. */
const noStorage = (): Storage => {
  throw new Error('no web storage')
}

async function createHarness(options: HarnessOptions = { offersViewAs: false }): Promise<ContractHarness> {
  await sql.unsafe(`TRUNCATE ${Object.keys(TABLE_SCHEMAS).map((table) => `"${table}"`).join(', ')}, unit_closure CASCADE`)
  let identity: AuthIdentity | null = null
  const listeners = new Set<(identity: AuthIdentity | null) => void>()
  const transport = handlerFetch(options)
  const viewAs = viewAsOver(noStorage)
  harnesses += 1
  const adapter: ContractAdapter = createRemoteDataAdapter(
    {
      url: 'https://backend.test',
      apiKey: 'publishable-test-key',
      identity: {
        current: () => identity,
        subscribe(listener): Unsubscribe {
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
          }
        },
      },
      accessToken: () => Promise.resolve(identity === null ? null : transport.tokenOf(identity)),
      fetch: transport.fetch,
      viewAs,
    },
    `contract-remote-${String(harnesses)}`,
    // No Realtime server here: live changes are covered by `live.dbtest.ts` and the adapter's unit tests.
    () => () => undefined,
  )
  return {
    adapter,
    viewAs: viewAs.choose,
    signIn(next) {
      identity = next
      for (const listener of [...listeners]) listener(next)
    },
    // A seed writes a state no command makes, often by rewriting a row in place at its version,
    // which the version guard refuses to any writer. Only these test writes run with the
    // triggers off (`replica`), and only for rows that exist: a new row still fires them all.
    seed: (table, rows) =>
      sql.begin(async (tx) => {
        const target = createPostgresStore(clientOf(tx), catalog).table(table)
        const key = (row: object) => primaryKeyOf(table).map((column) => (row as Record<string, unknown>)[column])
        const present = (row: object) => {
          const value = key(row)
          return target.get((value.length === 1 ? value[0] : value) as never)
        }
        const existing = await Promise.all(rows.map(async (row) => (await present(row)) !== undefined))
        await target.bulkPut(rows.filter((_row, index) => !existing[index]))
        const rewrites = rows.filter((_row, index) => existing[index])
        if (rewrites.length === 0) return
        await tx.unsafe('SET LOCAL session_replication_role = replica')
        await target.bulkPut(rewrites)
      }) as Promise<void>,
    // A store serves one request and remembers what it read (D-542), so each look at the rows has its own.
    rows: (table) => createPostgresStore(clientOf(sql), catalog).table(table).toArray() as never,
    async dispose() {},
  }
}

describeAdapterContract('remote adapter over the gateway', createHarness)

describe('several reads in one request (D-542)', () => {
  const owner = (): AuthIdentity => ({
    auth_user_id: AuthUserId.parse(crypto.randomUUID()),
    provider: 'google',
    email: CONTRACT_OWNER_EMAIL,
    email_verified: true,
    display_name: null,
  })
  const ask = ({ session, repositories }: ContractAdapter) => [
    () => session.current(),
    () => session.can([{ permission: { resource: 'soldiers', action: 'view' }, target: { kind: 'organization' } }]),
    () => repositories.organizations.current(),
    () => repositories.soldiers.list({ include_archived: false }),
    () => repositories.units.list({ include_archived: true }),
    () => repositories.soldier_preferences.mine(),
    () => repositories.roles.list({ include_archived: false }),
  ]

  it('answers together what each answers alone, for who may read, who is not linked and who is signed out', async () => {
    const harness = await createHarness()
    const first = owner()
    harness.signIn(first)
    expect((await harness.adapter.commands.organizations.bootstrapOwner(bootstrapInput())).ok).toBe(true)
    for (const identity of [first, { ...owner(), email: 'other@example.test' }, null]) {
      harness.signIn(identity)
      const alone: unknown[] = []
      for (const read of ask(harness.adapter)) alone.push(await read())
      expect(await Promise.all(ask(harness.adapter).map((read) => read()))).toEqual(alone)
    }
  })

  it('reads the database once for what the reads share', async () => {
    const harness = await createHarness()
    const identity = owner()
    harness.signIn(identity)
    expect((await harness.adapter.commands.organizations.bootstrapOwner(bootstrapInput())).ok).toBe(true)
    const statements: string[] = []
    const reads = createReadsGateway({
      transact: (work) =>
        sql.begin('isolation level serializable', (tx) =>
          work({
            query: (text, params) => {
              statements.push(text)
              return tx.unsafe(text, params)
            },
          }),
        ) as never,
      catalog,
      time: { now: () => CONTRACT_NOW },
      bootstrapOwnerEmail: CONTRACT_OWNER_EMAIL,
    })
    const call: GatewayRequest = { kind: 'repositories', group: 'soldiers', method: 'list', args: [{ include_archived: false }] }
    const one = await reads(identity, { kind: 'reads', calls: [call] })
    const alone = statements.length
    statements.length = 0
    const three = await reads(identity, { kind: 'reads', calls: [call, call, call] })
    expect(three).toEqual([...one, ...one, ...one])
    expect(statements).toHaveLength(alone)
  })
})

describe('looking as another soldier where the server does not offer it (D-507)', () => {
  it('refuses the administrator too, and runs nothing with their own powers', async () => {
    const harness = await createHarness()
    const owner: AuthIdentity = {
      auth_user_id: AuthUserId.parse(crypto.randomUUID()),
      provider: 'google',
      email: CONTRACT_OWNER_EMAIL,
      email_verified: true,
      display_name: null,
    }
    harness.signIn(owner)
    const input = bootstrapInput()
    expect((await harness.adapter.commands.organizations.bootstrapOwner(input)).ok).toBe(true)
    const session = await harness.adapter.session.current()
    expect(session.ok && session.value.status === 'linked' && session.value.administrator_id === undefined).toBe(true)

    harness.viewAs(input.soldier.id)
    const refused = await harness.adapter.session.current()
    expect(refused.ok ? null : refused.error.code).toBe('forbidden')
    const archived = await harness.adapter.commands.soldiers.archive({ id: input.soldier.id, expected_version: 1 })
    expect(archived.ok ? null : archived.error.code).toBe('forbidden')
    expect((await harness.rows('soldiers')).every((row) => row.archived_at === null)).toBe(true)
  })
})

describe('who really acted (D-507)', () => {
  it('records the administrator, the soldier and the call beside the write, and nothing for a read or a refusal', async () => {
    const harness = await createHarness({ offersViewAs: true })
    await sql.unsafe('DELETE FROM "audit"."viewed_acts"')
    const acts = async () => (await sql.unsafe('SELECT administrator_id, soldier_id, call, changes FROM "audit"."viewed_acts"')).map((row) => ({ ...row }))
    harness.signIn({
      auth_user_id: AuthUserId.parse(crypto.randomUUID()),
      provider: 'google',
      email: CONTRACT_OWNER_EMAIL,
      email_verified: true,
      display_name: null,
    })
    const input = bootstrapInput()
    const { commands, repositories } = harness.adapter
    expect((await commands.organizations.bootstrapOwner(input)).ok).toBe(true)
    const soldierId = SoldierId.parse(crypto.randomUUID())
    const soldier = await commands.soldiers.create({ ...newSoldier, id: soldierId })
    expect(soldier.ok ? null : soldier.error).toBeNull()
    expect(await acts()).toEqual([])

    harness.viewAs(soldierId)
    expect((await repositories.soldiers.list({ include_archived: false })).ok).toBe(true)
    const refused = await commands.soldiers.archive({ id: input.soldier.id, expected_version: 1 })
    expect(refused.ok).toBe(false)
    expect(await acts()).toEqual([])
    const saved = await commands.accounts.updateMyPreferences({ expected_version: null, preferences: SoldierPreferences.parse({}) })
    expect(saved.ok).toBe(true)
    expect(await acts()).toEqual([
      {
        administrator_id: input.soldier.id,
        soldier_id: soldierId,
        call: 'commands.accounts.updateMyPreferences',
        changes: [{ table: 'soldier_preferences', ids: [soldierId] }],
      },
    ])
  })
})

describe('remote adapter: the bootstrap claimant (D-005)', () => {
  it('lets no one but BOOTSTRAP_OWNER_EMAIL claim the empty organization', async () => {
    const harness = await createHarness()
    const stranger: AuthIdentity = {
      auth_user_id: AuthUserId.parse(crypto.randomUUID()),
      provider: 'google',
      email: 'someone-else@example.test',
      email_verified: true,
      display_name: null,
    }
    harness.signIn(stranger)
    const onboarding = await harness.adapter.session.onboardingState()
    expect(onboarding.ok && onboarding.value.bootstrap_available).toBe(false)
    const result = await harness.adapter.commands.organizations.bootstrapOwner(bootstrapInput())
    expect(result.ok ? null : result.error.code).toBe('bootstrap_not_allowed')
    expect(await harness.rows('organizations')).toEqual([])
    await harness.dispose()
  })

  it('matches the owner email without regard to case', async () => {
    const harness = await createHarness()
    harness.signIn({
      auth_user_id: AuthUserId.parse(crypto.randomUUID()),
      provider: 'google',
      email: CONTRACT_OWNER_EMAIL.toUpperCase(),
      email_verified: true,
      display_name: null,
    })
    const onboarding = await harness.adapter.session.onboardingState()
    expect(onboarding.ok && onboarding.value.bootstrap_available).toBe(true)
    await harness.dispose()
  })
})
