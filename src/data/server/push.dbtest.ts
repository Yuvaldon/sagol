import {
  AccessGrantId,
  AnnouncementId,
  AuthUserId,
  LeaveId,
  LeaveTypeGroupId,
  LeaveTypeId,
  OrganizationId,
  RoleId,
  SoldierAccountId,
  SoldierId,
  SoldierPreferences,
  TABLE_SCHEMAS,
  UnitId,
  UnitMembershipId,
  LeaveCommentId,
  type AuthIdentity,
  type PushPayload,
  type Result,
} from '@contracts'
import { NOTIFICATIONS } from '@config'
import postgres from 'postgres'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { ContractHarness } from '../contract-tests/harness'
import { seedActor, seedRotation } from '../contract-tests/support'
import { createCommandGateway, type GatewayResponse } from './gateway'
import { CATALOG_QUERY, catalogOf, createPostgresStore, type SqlClient, type StoreCatalog } from './postgresStore'
import { createPushDispatch, createPushSummary, type CommittedCall, type PushDevice, type PushSender } from './push'

// The push dispatch (D-354, D-355) over the migrated schema: the gateway hands each committed call over, and the
// dispatch reads who should hear about it from the committed state. The push service is a fake sender.

const url = import.meta.env.DATABASE_URL as string | undefined
if (url === undefined || url === '') throw new Error('test:db needs DATABASE_URL')

const sql = postgres(url, { max: 2, onnotice: () => undefined, connection: { TimeZone: 'UTC' } })
const NOW = '2026-11-08T10:00:00.000Z'
const ORGANIZATION = { anchor_type: 'organization' } as const
let catalog: StoreCatalog

const clientOf = (connection: postgres.Sql | postgres.TransactionSql): SqlClient => ({
  query: (text, params) => connection.unsafe(text, params),
})
const transact = ((work: (client: SqlClient) => Promise<unknown>) =>
  sql.begin('isolation level serializable', (tx) => work(clientOf(tx)))) as never

/** The support helpers only seed rows: this is the one port of the contract harness they use. */
const seeder = {
  seed: (table, rows) => createPostgresStore(clientOf(sql), catalog).table(table).bulkPut(rows as never),
} as Pick<ContractHarness, 'seed'> as ContractHarness

const owner: AuthIdentity = {
  auth_user_id: AuthUserId.parse(crypto.randomUUID()),
  provider: 'google',
  email: 'owner@example.test',
  email_verified: true,
  display_name: null,
}

let committed: CommittedCall[] = []
let gateway: ReturnType<typeof createCommandGateway>

const command = async (identity: AuthIdentity, group: string, method: string, input: unknown): Promise<GatewayResponse> =>
  gateway(identity, { kind: 'commands', group, method, args: [input] })

function valueOf(result: Result<unknown>): Record<string, unknown> {
  if (!result.ok) throw new Error(`unexpected refusal: ${result.error.code}`)
  return result.value as Record<string, unknown>
}

class FakeSender implements PushSender {
  sent: { endpoint: string; payload: PushPayload }[] = []
  answers = new Map<string, 'gone' | 'fail'>()
  send(device: PushDevice, payload: PushPayload): Promise<'sent' | 'gone'> {
    const answer = this.answers.get(device.endpoint)
    if (answer === 'fail') return Promise.reject(new Error('push service down'))
    this.sent.push({ endpoint: device.endpoint, payload })
    return Promise.resolve(answer ?? 'sent')
  }
}

const deviceOf = (name: string) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${name}-${crypto.randomUUID()}`,
  p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
  auth: 'tBHItJI5svbpez7KI4CCXg',
})

const organization = OrganizationId.parse(crypto.randomUUID())
const ownerId = SoldierId.parse(crypto.randomUUID())
let noa: Awaited<ReturnType<typeof seedActor>>
let ari: Awaited<ReturnType<typeof seedActor>>
let devices: Record<'owner' | 'noa' | 'ari', ReturnType<typeof deviceOf>>
let rotation: string
let typeId: LeaveTypeId
let sender: FakeSender
let logs: string[]
let waited: number[]
/** What happens while an answer waits to be news. */
let meanwhile: () => Promise<void> = () => Promise.resolve()
const wait = async (milliseconds: number) => {
  waited.push(milliseconds)
  await meanwhile()
}
let dispatch: (call: CommittedCall) => Promise<void>

/** Runs the dispatch of every call committed since the last one. */
async function dispatchCommitted() {
  const calls = committed
  committed = []
  for (const call of calls) await dispatch(call)
  return calls.length
}

/** A request of Noa's, from tomorrow unless said otherwise: told at once to who keeps the choice as it comes (D-571). */
const pendingLeave = async (start_date = '2026-11-09', end_date = '2026-11-10') => {
  const response = await command(owner, 'leaves', 'create', {
    id: LeaveId.parse(crypto.randomUUID()),
    soldier_id: noa.soldierId,
    leave_type_id: typeId,
    deployment_id: rotation,
    start_date,
    end_date,
    availability_effect_override: null,
    reason: null,
    properties: {},
    as_approved: false,
    acknowledged_rule_ids: [],
    comment: null,
  })
  return valueOf(response.result) as { id: LeaveId; version: number }
}

const subscriptionsOf = async () => (await sql.unsafe('SELECT endpoint FROM push_subscriptions')).map((row) => row.endpoint as string)

beforeAll(async () => {
  await sql.unsafe(`TRUNCATE ${Object.keys(TABLE_SCHEMAS).map((table) => `"${table}"`).join(', ')}, unit_closure CASCADE`)
  catalog = catalogOf(await sql.unsafe(CATALOG_QUERY))
  gateway = createCommandGateway({
    transact,
    catalog,
    time: { now: () => NOW },
    bootstrapOwnerEmail: owner.email,
    afterCommit: (call) => {
      committed.push(call)
    },
  })
  valueOf(
    (
      await command(owner, 'organizations', 'bootstrapOwner', {
        organization: { id: organization, name: 'Company', timezone: 'Asia/Jerusalem' },
        root_unit_id: UnitId.parse(crypto.randomUUID()),
        soldier: { id: ownerId, first_name: 'Dana', last_name: 'Levi' },
        membership_id: UnitMembershipId.parse(crypto.randomUUID()),
        owner_role: { id: RoleId.parse(crypto.randomUUID()), name: 'Owner' },
        account_id: SoldierAccountId.parse(crypto.randomUUID()),
        access_grant_id: AccessGrantId.parse(crypto.randomUUID()),
        rotation_group: { id: LeaveTypeGroupId.parse(crypto.randomUUID()), name: 'Rotation leave' },
        rotation_type: { id: LeaveTypeId.parse(crypto.randomUUID()), name: 'Rotation leave 1' },
      })
    ).result,
  )
  noa = await seedActor(seeder, organization, [], ORGANIZATION)
  ari = await seedActor(seeder, organization, [{ resource: 'leaves', action: 'approve' }], ORGANIZATION)
  rotation = await seedRotation(seeder, organization, [noa.soldierId])
  typeId = LeaveTypeId.parse(crypto.randomUUID())
  valueOf(
    (
      await command(owner, 'leave_types', 'create', {
        id: typeId,
        group_id: null,
        name: 'Home',
        color_key: 'teal',
        icon_key: null,
        availability_effect: 'unavailable',
        requires_reason: false,
        sort_order: 0,
      })
    ).result,
  )
  devices = { owner: deviceOf('owner'), noa: deviceOf('noa'), ari: deviceOf('ari') }
  valueOf((await command(owner, 'notifications', 'subscribe', devices.owner)).result)
  valueOf((await command(noa.identity, 'notifications', 'subscribe', devices.noa)).result)
  valueOf((await command(ari.identity, 'notifications', 'subscribe', devices.ari)).result)
})

beforeEach(() => {
  committed = []
  sender = new FakeSender()
  logs = []
  waited = []
  meanwhile = () => Promise.resolve()
  dispatch = createPushDispatch({ transact, catalog, time: { now: () => NOW }, sender, wait, log: (line) => logs.push(line) })
})

afterAll(async () => {
  await sql.end()
})

describe('push dispatch (D-354, D-355)', () => {
  it('tells the approvers of a new pending leave, never its actor or its soldier', async () => {
    await pendingLeave()
    expect(await dispatchCommitted()).toBe(1)
    expect(sender.sent).toEqual([
      {
        endpoint: devices.ari.endpoint,
        payload: expect.objectContaining({ kind: 'awaiting_me', soldier_name: 'Noa Cohen', count: 1, start_date: '2026-11-09' }),
      },
    ])
    expect(logs).toEqual([JSON.stringify({ push: { sent: 1, gone: 0, failed: 0 } })])
    expect(logs.join()).not.toContain(devices.ari.endpoint)
  })

  it("tells the leave's soldier of a step on it, and of a shared comment", async () => {
    const leave = await pendingLeave()
    await dispatchCommitted()
    sender.sent = []
    const step = await command(owner, 'leaves', 'transition', {
      id: leave.id,
      expected_version: leave.version,
      transition: 'approve',
      acknowledged_rule_ids: [],
      comment: null,
    })
    valueOf(step.result)
    await command(owner, 'leave_comments', 'add', { id: LeaveCommentId.parse(crypto.randomUUID()), leave_id: leave.id, body: 'Enjoy', visibility: 'shared' })
    await dispatchCommitted()
    expect(sender.sent.map((push) => [push.endpoint, push.payload.kind, 'outcome' in push.payload ? push.payload.outcome : null])).toEqual([
      [devices.noa.endpoint, 'my_request', 'approved'],
      [devices.noa.endpoint, 'my_request', 'comment'],
    ])
  })

  it('waits before an answer is told, and tells nothing of one taken back in time (D-529)', async () => {
    const leave = await pendingLeave()
    await dispatchCommitted()
    expect(waited).toEqual([])
    sender.sent = []
    const step = (transition: string, version: number) =>
      command(owner, 'leaves', 'transition', { id: leave.id, expected_version: version, transition, acknowledged_rule_ids: [], comment: null })
    const rejected = valueOf((await step('reject', leave.version)).result) as { version: number }
    meanwhile = async () => {
      valueOf((await step('reopen', rejected.version)).result)
    }
    await dispatchCommitted()
    expect(waited).toEqual([NOTIFICATIONS.answerHoldMs])
    // The taking back is a call of its own, and no news either.
    meanwhile = () => Promise.resolve()
    expect(await dispatchCommitted()).toBe(1)
    expect(sender.sent).toEqual([])
  })

  it('hands over nothing for a refused call, a read, or a write the clients never sync', async () => {
    const refused = await command(owner, 'leaves', 'transition', {
      id: LeaveId.parse(crypto.randomUUID()),
      expected_version: 1,
      transition: 'approve',
      acknowledged_rule_ids: [],
      comment: null,
    })
    expect(refused.result.ok).toBe(false)
    await gateway(owner, { kind: 'repositories', group: 'units', method: 'list', args: [{ include_archived: false }] })
    expect(committed).toEqual([])
    // An install is not synced to any client (D-351), so its write publishes no change.
    valueOf((await command(owner, 'notifications', 'subscribe', deviceOf('owner'))).result)
    expect(await dispatchCommitted()).toBe(0)
    expect(sender.sent).toEqual([])
    expect(logs).toEqual([])
  })

  it('tells whoever has notifications on of both kinds, whatever was saved of one before (D-589)', async () => {
    const preferences = SoldierPreferences.parse({ notifications: { awaiting_me: false } })
    valueOf((await command(ari.identity, 'accounts', 'updateMyPreferences', { expected_version: null, preferences })).result)
    await pendingLeave()
    await dispatchCommitted()
    expect(sender.sent).toHaveLength(1)
    const stored = await sql.unsafe('SELECT version FROM soldier_preferences WHERE soldier_id = $1', [ari.soldierId])
    const restored = SoldierPreferences.parse({})
    valueOf(
      (await command(ari.identity, 'accounts', 'updateMyPreferences', { expected_version: stored[0]?.version, preferences: restored })).result,
    )
  })

  it('forgets an install the push service no longer knows, and survives a failing service', async () => {
    const leave = await pendingLeave()
    committed = []
    sender.answers.set(devices.noa.endpoint, 'gone')
    valueOf(
      (await command(owner, 'leaves', 'transition', { id: leave.id, expected_version: leave.version, transition: 'reject', acknowledged_rule_ids: [], comment: null }))
        .result,
    )
    await dispatchCommitted()
    expect(await subscriptionsOf()).not.toContain(devices.noa.endpoint)
    expect(logs).toEqual([JSON.stringify({ push: { sent: 0, gone: 1, failed: 0 } })])

    logs = []
    const failing = createPushDispatch({
      transact,
      catalog,
      time: { now: () => NOW },
      sender: { send: () => Promise.reject(new Error('down')) },
      wait,
      log: (line) => logs.push(line),
    })
    await pendingLeave()
    const [call] = committed
    committed = []
    if (call === undefined) throw new Error('nothing committed')
    await expect(failing(call)).resolves.toBeUndefined()
    expect(logs).toEqual([JSON.stringify({ push: { sent: 0, gone: 0, failed: 1 } })])
    expect(await subscriptionsOf()).toContain(devices.ari.endpoint)
  })

  it('never throws, whatever the store does', async () => {
    const broken = createPushDispatch({
      transact: () => Promise.reject(new Error('database down')),
      catalog,
      time: { now: () => NOW },
      sender,
      wait,
      log: (line) => logs.push(line),
    })
    await expect(broken({ identity: owner, viewAs: null, changes: [{ table: 'leave_events', ids: [crypto.randomUUID()] }] })).resolves.toBeUndefined()
    expect(logs).toEqual([JSON.stringify({ push: { code: 'dispatch_failed' } })])
  })
})

describe('the pace and the summary of what awaits an answer (D-571, D-572)', () => {
  const EVENING = '2026-11-08T18:00:00.000Z'
  const summaryAt = (now: string) => createPushSummary({ transact, catalog, time: { now: () => now }, sender, log: (line) => logs.push(line) })
  /** What Ari got: whoever else may answer hears of the same by their own choice. */
  const toAri = () => sender.sent.filter((push) => push.endpoint === devices.ari.endpoint)
  const choose = async (notifications: object) => {
    const [stored] = await sql.unsafe('SELECT version FROM soldier_preferences WHERE soldier_id = $1', [ari.soldierId])
    const preferences = SoldierPreferences.parse({ notifications })
    valueOf((await command(ari.identity, 'accounts', 'updateMyPreferences', { expected_version: stored?.version ?? null, preferences })).result)
  }

  beforeEach(async () => {
    await sql.unsafe('DELETE FROM push_summaries')
    await sql.unsafe("UPDATE leaves SET status = 'cancelled', version = version + 1")
    await choose({})
    committed = []
  })

  it('keeps a later request for the summary, which goes once, at its hour, with what still waits', async () => {
    await pendingLeave('2026-11-20', '2026-11-21')
    await pendingLeave('2026-11-15', '2026-11-16')
    await dispatchCommitted()
    expect(toAri()).toEqual([])

    await summaryAt('2026-11-08T17:00:00.000Z')()
    expect(toAri()).toEqual([])
    await summaryAt(EVENING)()
    expect(toAri()).toEqual([
      { endpoint: devices.ari.endpoint, payload: expect.objectContaining({ kind: 'awaiting_me', count: 2, soldier_name: 'Noa Cohen', start_date: '2026-11-15' }) },
    ])
    sender.sent = []
    await summaryAt('2026-11-08T19:00:00.000Z')()
    expect(toAri()).toEqual([])
    await summaryAt('2026-11-09T18:00:00.000Z')()
    expect(toAri()).toHaveLength(1)
  })

  it('does not ask for what nobody can answer any more: a closed rotation', async () => {
    await pendingLeave('2026-11-15', '2026-11-16')
    await dispatchCommitted()
    sender.sent = []
    await sql.unsafe("UPDATE deployments SET closed_at = '2026-11-08T12:00:00.000Z', closed_by = (SELECT id FROM soldiers LIMIT 1), end_date = COALESCE(end_date, '2026-11-30'), version = version + 1")
    await summaryAt(EVENING)()
    expect(toAri()).toEqual([])
    await sql.unsafe('UPDATE deployments SET closed_at = NULL, closed_by = NULL, version = version + 1')
  })

  it('is silent when nothing waits', async () => {
    await summaryAt(EVENING)()
    expect(toAri()).toEqual([])
    expect(logs).toEqual([])
  })

  it('tells of each at once to who chose so, and then nothing in the evening', async () => {
    await choose({ awaiting_pace: 'each' })
    committed = []
    await pendingLeave('2026-11-15', '2026-11-16')
    await dispatchCommitted()
    expect(toAri()).toHaveLength(1)
    sender.sent = []
    await summaryAt(EVENING)()
    expect(toAri()).toEqual([])
  })

  it('never throws', async () => {
    const broken = createPushSummary({ transact: () => Promise.reject(new Error('down')), catalog, time: { now: () => EVENING }, sender, log: (line) => logs.push(line) })
    await expect(broken()).resolves.toBeUndefined()
    expect(logs).toEqual([JSON.stringify({ push: { code: 'summary_failed' } })])
  })
})

describe('a message of an administrator (D-576)', () => {
  it('tells everyone that there is one, not what it says, and nothing more when it is read or taken back', async () => {
    const id = AnnouncementId.parse(crypto.randomUUID())
    valueOf((await command(owner, 'announcements', 'send', { id, soldier_id: null, soldier_ids: null, body: 'Bring your boots' })).result)
    await dispatchCommitted()
    expect(sender.sent).toContainEqual({ endpoint: devices.ari.endpoint, payload: { kind: 'message', author_name: 'Dana Levi' } })
    expect(sender.sent.map((push) => push.endpoint)).not.toContain(devices.owner.endpoint)
    sender.sent = []
    await command(ari.identity, 'announcements', 'read', { id })
    await command(owner, 'announcements', 'takeBack', { id })
    expect(await dispatchCommitted()).toBe(2)
    expect(sender.sent).toEqual([])
  })
})

describe('a turn of a rotation (D-573)', () => {
  it('is put in with no push to its soldier', async () => {
    valueOf((await command(noa.identity, 'notifications', 'subscribe', devices.noa)).result)
    const [turn] = await sql.unsafe('SELECT t.id FROM leave_types t JOIN leave_type_groups g ON g.id = t.group_id WHERE g.is_rotation_leave')
    const created = (leave_type_id: LeaveTypeId, start_date: string) =>
      command(owner, 'leaves', 'create', {
        id: LeaveId.parse(crypto.randomUUID()), soldier_id: noa.soldierId, leave_type_id, deployment_id: rotation, start_date, end_date: start_date,
        availability_effect_override: null, reason: null, properties: {}, as_approved: true, acknowledged_rule_ids: [], comment: null,
      })
    valueOf((await created(LeaveTypeId.parse(turn?.id), '2026-11-22')).result)
    await dispatchCommitted()
    expect(sender.sent).toEqual([])
    valueOf((await created(typeId, '2026-11-24')).result)
    await dispatchCommitted()
    expect(sender.sent).toMatchObject([{ endpoint: devices.noa.endpoint, payload: { kind: 'my_request', outcome: 'created' } }])
  })
})
