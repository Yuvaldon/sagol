import {
  AccessGrantId,
  AuthUserId,
  LeaveId,
  LeaveTypeGroupId,
  LeaveTypeId,
  OrganizationId,
  RoleId,
  SheetLinkId,
  SheetOverview,
  SoldierAccountId,
  SoldierId,
  TABLE_SCHEMAS,
  UnitId,
  UnitMembershipId,
  type AuthIdentity,
  type CalendarDate,
  type DataChange,
  type Result,
} from '@contracts'
import { COMPANY_SHEET, NOTIFICATIONS } from '@config'
import { instantAt, millisecondsUntil, sheetHealth } from '@domain'
import postgres from 'postgres'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import type { ContractHarness } from '../../contract-tests/harness'
import { seedRotation } from '../../contract-tests/support'
import { createCommandGateway, type GatewayDependencies } from '../gateway'
import { CATALOG_QUERY, catalogOf, createPostgresStore, type SqlClient, type StoreCatalog } from '../postgresStore'
import { FakeSheet, fakeKey } from './fakeSheet'
import { createGoogleSheet } from './google'
import { createSheetRun } from './run'

// The sync from a command to the board (D-600), over the migrated schema: leaves are given and answered through the gateway, the
// run is handed each commit as the function hands it, and the sheet is a stand-in that works its board out as the real one does.

const url = import.meta.env.DATABASE_URL as string | undefined
if (url === undefined || url === '') throw new Error('test:db needs DATABASE_URL')

const sql = postgres(url, { max: 4, onnotice: () => undefined, connection: { TimeZone: 'UTC' } })
const SHEET_ID = 'the-copy'
let catalog: StoreCatalog
let now = '2027-01-02T10:00:00.000Z'
const time = { now: () => now }
const later = (minutes: number) => {
  now = instantAt(millisecondsUntil(instantAt(0), now) + minutes * 60_000)
}

const clientOf = (connection: postgres.Sql | postgres.TransactionSql): SqlClient => ({ query: (text, params) => connection.unsafe(text, params) })
const transact = ((work: (client: SqlClient) => Promise<unknown>) => sql.begin('isolation level serializable', (tx) => work(clientOf(tx)))) as never
const seeder = {
  seed: (table, rows) => createPostgresStore(clientOf(sql), catalog).table(table).bulkPut(rows as never),
} as Pick<ContractHarness, 'seed'> as ContractHarness

const owner: AuthIdentity = { auth_user_id: AuthUserId.parse(crypto.randomUUID()), provider: 'google', email: 'owner@example.test', email_verified: true, display_name: null }
const organization = OrganizationId.parse(crypto.randomUUID())
const DAN = SoldierId.parse(crypto.randomUUID())
const NOA = SoldierId.parse(crypto.randomUUID())
const [dan, noa] = ['דן גל', 'נועה (נוני) בר']
const home = LeaveTypeId.parse(crypto.randomUUID())
let rotation: string
let key: string

let sheet: FakeSheet
let logs: string[]
let waited: number[]
let commits: (readonly DataChange[])[]
let gateway: ReturnType<typeof createCommandGateway>
let run: ReturnType<typeof createSheetRun>
/** What happens while an answer may still be taken back. */
let meanwhile: () => Promise<unknown> = () => Promise.resolve()

function valueOf<T>(result: Result<unknown>): T {
  if (!result.ok) throw new Error(`unexpected refusal: ${JSON.stringify(result.error)}`)
  return result.value as T
}
const ask = async (group: string, method: string, ...args: unknown[]) => (await gateway(owner, { kind: 'commands', group, method, args })).result
const command = async <T>(group: string, method: string, input: unknown): Promise<T> => valueOf<T>(await ask(group, method, input))
const overview = async () => SheetOverview.parse(valueOf((await gateway(owner, { kind: 'repositories', group: 'sheet', method: 'overview', args: [] })).result))
const health = async () => sheetHealth(await overview(), COMPANY_SHEET)

/** What the function does after each commit. */
async function settle(): Promise<void> {
  while (commits.length > 0) {
    const changes = commits.shift()
    if (changes !== undefined) await run.onChange(changes)
  }
}

type Given = { id: LeaveId; version: number }
const give = async (soldier_id: SoldierId, start_date: CalendarDate, end_date: CalendarDate, as_approved = true): Promise<Given> =>
  command('leaves', 'create', {
    id: LeaveId.parse(crypto.randomUUID()),
    soldier_id,
    leave_type_id: home,
    deployment_id: rotation,
    start_date,
    end_date,
    availability_effect_override: null,
    reason: 'משהו פרטי',
    properties: {},
    as_approved,
    acknowledged_rule_ids: [],
    comment: null,
  })
const step = (leave: Given, transition: string): Promise<Given> =>
  command('leaves', 'transition', { id: leave.id, expected_version: leave.version, transition, acknowledged_rule_ids: [], comment: null })
const move = (leave: Given, start_date: CalendarDate, end_date: CalendarDate): Promise<Given> =>
  command('leaves', 'update', { id: leave.id, expected_version: leave.version, changes: { start_date, end_date }, acknowledged_rule_ids: [] })

/** Linked, read once, and started. */
async function started(): Promise<void> {
  await command('sheet', 'link', { id: SheetLinkId.parse(crypto.randomUUID()) })
  await settle()
  await command('sheet', 'setActive', { is_active: true })
  await settle()
}

const runWith = (sheet_id = SHEET_ID) =>
  createSheetRun({
    transact,
    catalog,
    time,
    sheet_id,
    service: createGoogleSheet({ sheetId: sheet_id, key, fetch: sheet.fetch, time, wait: () => Promise.resolve() }),
    wait: async (milliseconds) => {
      waited.push(milliseconds)
      await meanwhile()
    },
    log: (line) => logs.push(line),
  })

const gatewayWith = (more: Partial<GatewayDependencies>) =>
  createCommandGateway({ transact, catalog, time, bootstrapOwnerEmail: owner.email, afterCommit: ({ changes }) => commits.push(changes), ...more })

beforeAll(async () => {
  await sql.unsafe(`TRUNCATE ${Object.keys(TABLE_SCHEMAS).map((table) => `"${table}"`).join(', ')}, unit_closure CASCADE`)
  catalog = catalogOf(await sql.unsafe(CATALOG_QUERY))
  key = (await fakeKey()).json
  commits = []
  gateway = gatewayWith({})
  const rootUnit = UnitId.parse(crypto.randomUUID())
  await command('organizations', 'bootstrapOwner', {
    organization: { id: organization, name: 'Company', timezone: 'Asia/Jerusalem' },
    root_unit_id: rootUnit,
    soldier: { id: SoldierId.parse(crypto.randomUUID()), first_name: 'Dana', last_name: 'Levi' },
    membership_id: UnitMembershipId.parse(crypto.randomUUID()),
    owner_role: { id: RoleId.parse(crypto.randomUUID()), name: 'Owner' },
    account_id: SoldierAccountId.parse(crypto.randomUUID()),
    access_grant_id: AccessGrantId.parse(crypto.randomUUID()),
    rotation_group: { id: LeaveTypeGroupId.parse(crypto.randomUUID()), name: 'Rotation leave' },
    rotation_type: { id: LeaveTypeId.parse(crypto.randomUUID()), name: 'Rotation leave 1' },
  })
  const audit = { created_at: now, created_by: null, updated_at: now, updated_by: null, version: 1, archived_at: null }
  await seeder.seed(
    'soldiers',
    [
      { id: DAN, first_name: 'דן', last_name: 'גל' },
      { id: NOA, first_name: 'נועה', last_name: 'בר' },
    ].map((person) => ({ ...person, organization_id: organization, nickname: null, command_rank_id: null, status: 'active', properties: {}, ...audit })),
  )
  rotation = await seedRotation(seeder, organization, [DAN, NOA], { start_date: '2027-01-03', end_date: '2027-03-02' })
  await command('leave_types', 'create', { id: home, group_id: null, name: 'Home', color_key: 'teal', icon_key: null, availability_effect: 'unavailable', requires_reason: false, sort_order: 0 })
})

beforeEach(async () => {
  await sql.unsafe('TRUNCATE leaves, leave_events, leave_comments, sheet_links, sheet_people, sheet_rows CASCADE')
  now = '2027-01-02T10:00:00.000Z'
  commits = []
  logs = []
  waited = []
  meanwhile = () => Promise.resolve()
  sheet = new FakeSheet({ people: [{ name: dan, base: (day) => day % 14 < 8 }, { name: noa }, { name: 'מישהו אחר' }], firstDay: '2027-01-03', dayCount: 59 })
  gateway = gatewayWith({ sheet: { sheet_id: SHEET_ID } })
  run = runWith()
})

afterAll(async () => {
  await sql.end()
})

describe('before it is started (D-600)', () => {
  it('is not there at all where the deploy offers no sheet', async () => {
    gateway = gatewayWith({})
    expect(valueOf((await gateway(owner, { kind: 'repositories', group: 'sheet', method: 'overview', args: [] })).result)).toBeNull()
    expect(await ask('sheet', 'link', { id: crypto.randomUUID() })).toMatchObject({ ok: false, error: { code: 'not_found' } })
  })

  it('lists everything it would write, matches who has one name, and writes nothing', async () => {
    await give(DAN, '2027-01-05', '2027-01-07')
    await give(NOA, '2027-01-09', '2027-01-12')
    await give(NOA, '2027-02-01', '2027-02-02')
    sheet.add({ name: dan, start: '2027-01-05', end: '2027-01-07' })
    sheet.add({ name: noa, start: '2027-01-10', end: '2027-01-11' })
    await command('sheet', 'link', { id: crypto.randomUUID() })
    await settle()
    const { link, people, unmatched } = await overview()
    expect(people.map((person) => person.sheet_name).toSorted()).toEqual([dan, noa].toSorted())
    expect(unmatched).toEqual([])
    expect(link?.names).toEqual([dan, noa, 'מישהו אחר'])
    expect(link?.steps.map(({ kind }) => kind).toSorted()).toEqual(['add', 'adopt', 'adopt_days', 'mark', 'mark'])
    expect(link?.steps).toContainEqual({ kind: 'adopt_days', soldier_id: NOA, start_date: '2027-01-09', end_date: '2027-01-12', from: { start_date: '2027-01-10', end_date: '2027-01-11' } })
    expect(sheet.written).toEqual([])
    expect(await health()).toBe('paused')
    later(5)
    await run.onKnock()
    expect(sheet.written).toEqual([])
  })

  it('is not started before the sheet was read, nor while it cannot be', async () => {
    await command('sheet', 'link', { id: crypto.randomUUID() })
    expect(await ask('sheet', 'setActive', { is_active: true })).toMatchObject({ ok: false, error: { code: 'validation_failed' } })
    sheet.failing = { read: 403 }
    await settle()
    expect((await overview()).link).toMatchObject({ failure: 'refused', checked_at: null })
    expect(await ask('sheet', 'setActive', { is_active: true })).toMatchObject({ ok: false, error: { code: 'validation_failed' } })
  })

  it('leaves to a person who has no name of their own, and refuses a name that is not there or is taken', async () => {
    sheet.people[1] = { name: 'נועה בר כהן', fixed: '' }
    await started()
    expect((await overview()).unmatched).toEqual([NOA])
    expect(await health()).toBe('trouble')
    expect(await ask('sheet', 'match', { soldier_id: NOA, sheet_name: 'אין כזה' })).toMatchObject({ ok: false })
    expect(await ask('sheet', 'match', { soldier_id: NOA, sheet_name: dan })).toMatchObject({ ok: false })
    await give(NOA, '2027-01-09', '2027-01-12')
    await command('sheet', 'match', { soldier_id: NOA, sheet_name: 'נועה בר כהן' })
    await settle()
    expect(sheet.rows()).toMatchObject([{ name: 'נועה בר כהן', start: '2027-01-09' }])
    expect(await health()).toBe('equal')
  })
})

describe('once it is started (D-600)', () => {
  it('carries an approved leave through its whole life, and tells no reason', async () => {
    await started()
    const asked = await give(DAN, '2027-01-05', '2027-01-07', false)
    await settle()
    expect(sheet.rows()).toEqual([])
    let leave = await step(asked, 'approve')
    await settle()
    expect(waited.at(-1)).toBe(NOTIFICATIONS.answerHoldMs)
    expect(sheet.rows()).toMatchObject([{ name: dan, start: '2027-01-05', end: '2027-01-07', reason: 'יציאה', status: 'אושרה', id: leave.id }])
    expect(sheet.board(dan).slice(0, 7)).toBe('בביייבב')
    expect(JSON.stringify(sheet.written)).not.toContain('פרטי')
    expect(await health()).toBe('equal')
    leave = await move(leave, '2027-01-06', '2027-01-08')
    await settle()
    expect(sheet.rows()).toMatchObject([{ start: '2027-01-06', end: '2027-01-08' }])
    leave = await step(leave, 'cancel')
    await settle()
    expect(sheet.rows()).toMatchObject([{ status: 'נדחתה', id: leave.id }])
    expect(sheet.board(dan)).toBe('ב'.repeat(59))
    await step(leave, 'reopen').then((again) => step(again, 'approve'))
    await settle()
    expect(sheet.rows()).toMatchObject([{ status: 'אושרה', id: leave.id }])
    expect(await health()).toBe('equal')
  })

  it('leaves no row of an approval that was taken back in time', async () => {
    await started()
    const asked = await give(DAN, '2027-01-05', '2027-01-07', false)
    const approved = await step(asked, 'approve')
    meanwhile = async () => {
      meanwhile = () => Promise.resolve()
      await step(approved, 'reopen')
    }
    await settle()
    expect(sheet.rows()).toEqual([])
  })

  it('writes what changed while it was paused once it goes on, and nothing while it is', async () => {
    await started()
    const leave = await give(DAN, '2027-01-05', '2027-01-07')
    await settle()
    await command('sheet', 'setActive', { is_active: false })
    await settle()
    const before = sheet.written.length
    await move(leave, '2027-01-06', '2027-01-07')
    await give(DAN, '2027-02-05', '2027-02-07')
    await settle()
    later(5)
    await run.onKnock()
    expect(sheet.written).toHaveLength(before)
    expect((await overview()).link?.steps.map(({ kind }) => kind)).toEqual(['change', 'add'])
    await command('sheet', 'setActive', { is_active: true })
    await settle()
    expect(sheet.rows().map(({ start }) => start)).toEqual(['2027-01-06', '2027-02-05'])
    expect(await health()).toBe('equal')
  })

  it('finds on the next knock what someone changed by hand, leaves it, and writes over it only when asked', async () => {
    await started()
    await give(DAN, '2027-01-05', '2027-01-07')
    await settle()
    const cells = sheet.requests[1] ?? []
    cells[5] = Number(cells[5]) + 1
    later(1)
    await run.onKnock()
    expect(await health()).toBe('equal')
    later(4)
    await run.onKnock()
    expect(await health()).toBe('trouble')
    expect((await overview()).link?.differences).toMatchObject([
      { kind: 'row', soldier_id: DAN, found: { end_date: '2027-01-08' } },
      { kind: 'days', soldier_id: DAN, start_date: '2027-01-08', end_date: '2027-01-08', away: false },
    ])
    expect(sheet.rows()).toMatchObject([{ end: '2027-01-08' }])
    await command('sheet', 'overrule', { soldier_id: DAN })
    await settle()
    expect(sheet.rows()).toMatchObject([{ end: '2027-01-07' }])
    expect((await overview()).people.some((person) => person.is_overruled)).toBe(false)
    expect(await health()).toBe('equal')
  })

  it('goes round again for a change that came while it ran, as two runs never go on together', async () => {
    await started()
    await give(DAN, '2027-01-05', '2027-01-07')
    const first = commits.shift() ?? []
    sheet.before = async (what) => {
      if (what !== 'write') return
      sheet.before = () => undefined
      await give(NOA, '2027-01-09', '2027-01-12')
      const reads = sheet.reads
      await run.onChange(commits.shift() ?? [])
      expect(sheet.reads).toBe(reads)
    }
    await run.onChange(first)
    expect(sheet.rows().map(({ name }) => name)).toEqual([dan, noa])
    expect(await health()).toBe('equal')
  })

  it('makes up for a run that failed before, during and after it wrote', async () => {
    await started()
    let leave = await give(DAN, '2027-02-05', '2027-02-07')
    await settle()
    leave = await move(leave, '2027-01-05', '2027-01-07')
    sheet.failing = { read: 500 }
    await settle()
    expect((await overview()).link).toMatchObject({ failure: 'unreachable', failing_since: now })
    expect(await health()).toBe('trouble')
    sheet.failing = { write: 'cut' }
    later(5)
    await run.onKnock()
    expect(sheet.rows()).toMatchObject([{ start: '2027-01-05' }])
    // It was written and nobody knows it: what the app goes on to change is still its own row.
    leave = await move(leave, '2027-01-06', '2027-01-09')
    await settle()
    leave = await move(leave, '2027-01-07', '2027-01-09')
    sheet.failing = { write: 500 }
    await settle()
    sheet.failing = {}
    later(5)
    await run.onKnock()
    expect(sheet.rows()).toMatchObject([{ start: '2027-01-07', end: '2027-01-09', id: leave.id }])
    expect((await overview()).link).toMatchObject({ failure: null, failing_since: null, differences: [] })
    expect(await health()).toBe('equal')
  })

  it('lets go of a link whose run was cut', async () => {
    await started()
    await give(DAN, '2027-01-05', '2027-01-07')
    await sql.unsafe(`UPDATE sheet_links SET leased_until = '2027-01-02T10:02:00Z'`)
    await settle()
    expect(sheet.rows()).toEqual([])
    later(5)
    await run.onKnock()
    expect(sheet.rows()).toHaveLength(1)
  })

  it('tells of a row of someone else’s that was lost in the same second, until it is put back', async () => {
    await started()
    await settle()
    sheet.add({ name: 'מישהו אחר', start: '2027-01-20', end: '2027-01-21' })
    // Someone puts a row in above between the reading and the writing, so what was the empty row is theirs now.
    sheet.before = (what) => {
      if (what !== 'write') return
      sheet.before = () => undefined
      sheet.requests.splice(1, 0, [])
    }
    await give(DAN, '2027-01-05', '2027-01-07')
    await settle()
    const lost = { kind: 'lost_row', found: { name: 'מישהו אחר', start_date: '2027-01-20', end_date: '2027-01-21', status: 'approved' } }
    expect((await overview()).link?.differences).toEqual([lost])
    later(5)
    await run.onKnock()
    expect((await overview()).link?.differences).toEqual([lost])
    expect(await health()).toBe('trouble')
    sheet.add({ name: 'מישהו אחר', start: '2027-01-20', end: '2027-01-21' })
    later(5)
    await run.onKnock()
    expect(await health()).toBe('equal')
  })

  it('stops at a header that is gone and where there is no room, and writes into no other file', async () => {
    await started()
    const headers = sheet.requests[0] ?? []
    headers[8] = 'מצב'
    await give(DAN, '2027-01-05', '2027-01-07')
    const before = sheet.written.length
    await settle()
    expect((await overview()).link?.failure).toBe('layout')
    expect(sheet.written).toHaveLength(before)
    headers[8] = 'סטטוס'
    for (const row of sheet.requests.slice(1)) row[7] = 'תפוס'
    later(5)
    await run.onKnock()
    expect((await overview()).link?.failure).toBe('full')
    run = runWith('another-file')
    later(5)
    await run.onKnock()
    expect((await overview()).link?.failure).toBe('other_file')
    expect(sheet.rows()).toEqual([])
  })

  it('tells of who is not called up there, and never shows equal on an old reading', async () => {
    sheet.people[0] = { name: dan, calledUp: false, fixed: '' }
    await started()
    expect((await overview()).link?.differences).toEqual([{ kind: 'not_called_up', soldier_id: DAN }])
    sheet.people[0] = { name: dan, fixed: 'אבגדהוש' }
    later(5)
    await run.onKnock()
    expect(await health()).toBe('equal')
    later(16)
    expect(await health()).toBe('trouble')
  })

  it('logs counts and codes, and never a name, a day or the key', async () => {
    await started()
    await give(DAN, '2027-01-05', '2027-01-07')
    await settle()
    sheet.failing = { read: 403 }
    later(5)
    await run.onKnock()
    expect(logs.map((line): unknown => JSON.parse(line))).toEqual([{ sheet: { rows: 0, marks: 2 } }, { sheet: { rows: 1, marks: 0 } }, { sheet: { code: 'refused' } }])
  })
})
