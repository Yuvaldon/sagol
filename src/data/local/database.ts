import { FIRST_ROTATION_LEAVE_COLOR } from '@config'
import { AvailabilityEffect, MembershipType, RoleReach, UnitKind, type TableRow, type TimeSource } from '@contracts'
import { compareInstants, dayBefore, todayIn } from '@domain'
import Dexie, { type Transaction } from 'dexie'
import { changeCounterStart } from './changeCounters'
import { parsedRow } from './failure'
import { STORES, type Store } from './store'

// The IndexedDB store of the local adapter (D-021). Every table of the schema exists from the
// first version, because the policy snapshot reads most of them on every check. Table and column
// names are schema.sql names (D-038). Primary keys and uniques mirror it where IndexedDB can: a
// compound key holding NULL is not indexed, which acts as a partial index on "NOT NULL".

const DATABASE_VERSION = 16

/** Versions 1 and 2 keyed a soldier's tags by the pair; format 3 gives each row an id and a scope (D-221). */
const VERSION_2_SOLDIER_TAGS = '[soldier_id+tag_id], organization_id, tag_id'
/** IndexedDB cannot change a primary key: the rows move through this table while `soldier_tags` is made again. */
const MOVING_SOLDIER_TAGS = 'soldier_tags_moving'

/** Version 1 indexed the account links as unique; version 2 checks that among links not revoked, in code (D-163). */
const VERSION_1_ACCOUNTS = 'id, organization_id, auth_user_id, &[organization_id+auth_user_id], &soldier_id'

/** The new columns of roles and grants (D-610). Nobody holds more or less after it: nothing follows a role's reach yet. */
async function accessTemplates(transaction: Transaction): Promise<void> {
  type Use = Pick<TableRow<'access_grants'>, 'role_id'> & { readonly anchor_type: string; readonly archived_at?: string | null; readonly revoked_at?: string | null }
  const bindings = await transaction.table<Use>('rank_role_bindings').toArray()
  const grants = await transaction.table<Use>('access_grants').toArray()
  const organizations = await transaction.table<Pick<TableRow<'organizations'>, 'baseline_role_id'>>('organizations').toArray()
  const used = new Map<string, Set<string>>()
  const count = (roleId: string, anchor: string) => used.set(roleId, new Set([...(used.get(roleId) ?? []), anchor]))
  for (const binding of bindings) if (binding.archived_at === null) count(binding.role_id, binding.anchor_type)
  for (const grant of grants) if (grant.revoked_at === null) count(grant.role_id, grant.anchor_type)
  for (const { baseline_role_id } of organizations) if (baseline_role_id !== null) count(baseline_role_id, RoleReach.enum.self)
  await transaction
    .table<TableRow<'roles'>>('roles')
    .toCollection()
    .modify((role) => {
      const [only, ...others] = used.get(role.id) ?? []
      role.reach = others.length === 0 && (only === RoleReach.enum.self || only === RoleReach.enum.organization) ? only : null
      role.reach_level_id = null
    })
  await transaction.table('access_grants').toCollection().modify({ paused_at: null, paused_by: null })
}

type Organization = Pick<TableRow<'organizations'>, 'id' | 'name' | 'timezone'>
type Unit = Pick<TableRow<'units'>, 'id' | 'organization_id' | 'parent_id' | 'archived_at' | 'updated_at' | 'version'>
type Soldier = Pick<TableRow<'soldiers'>, 'id' | 'organization_id' | 'created_at' | 'archived_at'>
type Membership = Pick<TableRow<'unit_memberships'>, 'soldier_id' | 'membership_type' | 'valid_from'>

/**
 * One root per organization and the soldiers' history in it, as the server's migration does (D-321): an organization
 * whose live top-level units are not exactly one gets a root named for it, the others move under it, and each soldier
 * is placed in the root from the day they were created to the day before their first primary membership (or on, open,
 * when a soldier not archived has none).
 */
async function oneRoot(transaction: Transaction, time: TimeSource): Promise<void> {
  const now = time.now()
  const units = transaction.table<Unit>('units')
  const memberships = transaction.table<Membership>('unit_memberships')
  const allUnits = await units.toArray()
  const allMemberships = await memberships.toArray()
  const organizations = await transaction.table<Organization>('organizations').toArray()
  const roots = new Map<string, string>()
  for (const organization of organizations) {
    const tops = allUnits.filter((unit) => unit.organization_id === organization.id && unit.parent_id === null && unit.archived_at === null)
    const [only] = tops
    if (tops.length === 1 && only !== undefined) {
      roots.set(organization.id, only.id)
      continue
    }
    const root = parsedRow('units', {
      id: crypto.randomUUID(),
      organization_id: organization.id,
      name: organization.name,
      code: null,
      parent_id: null,
      unit_level_id: null,
      kind: UnitKind.enum.standing,
      valid_from: null,
      valid_to: null,
      color_key: null,
      sort_order: 0,
      properties: {},
      created_at: now,
      created_by: null,
      updated_at: now,
      updated_by: null,
      version: 1,
      archived_at: null,
    })
    await units.add(root)
    for (const top of tops) await units.update(top.id, { parent_id: root.id, updated_at: now, version: top.version + 1 })
    roots.set(organization.id, root.id)
  }
  const timezones = new Map(organizations.map((row) => [row.id, row.timezone]))
  for (const soldier of await transaction.table<Soldier>('soldiers').toArray()) {
    const root = roots.get(soldier.organization_id)
    const timezone = timezones.get(soldier.organization_id)
    if (root === undefined || timezone === undefined) continue
    const createdOn = todayIn(timezone, soldier.created_at)
    const [first] = allMemberships
      .filter((row) => row.soldier_id === soldier.id && row.membership_type === MembershipType.enum.primary)
      .map((row) => row.valid_from)
      .sort()
    if (first === undefined ? soldier.archived_at !== null : first <= createdOn) continue
    await memberships.add(
      parsedRow('unit_memberships', {
        id: crypto.randomUUID(),
        organization_id: soldier.organization_id,
        soldier_id: soldier.id,
        unit_id: root,
        membership_type: MembershipType.enum.primary,
        valid_from: createdOn,
        valid_to: first === undefined ? null : dayBefore(first),
        change_seq: 0,
        created_at: now,
        created_by: null,
        updated_at: now,
        updated_by: null,
        version: 1,
      }),
    )
  }
}

/** The built-in leave group's names for the organizations a store holds from before (D-347): user data, proposed by the UI. */
export interface RotationLeaveNames {
  readonly group: string
  readonly type: string
}

type LeaveTypeGroup = Pick<TableRow<'leave_type_groups'>, 'organization_id' | 'is_rotation_leave' | 'sort_order'>

/**
 * Every organization gets the built-in "סבב יציאות" group and its first type, as the server's migration gives them
 * (D-345, D-347); the groups from before are ordinary ones.
 */
async function rotationLeave(transaction: Transaction, time: TimeSource, names: RotationLeaveNames): Promise<void> {
  const now = time.now()
  const groups = transaction.table<LeaveTypeGroup>('leave_type_groups')
  // The built-in group comes first: the groups from before move down one place.
  await groups.toCollection().modify((group: LeaveTypeGroup) => {
    Object.assign(group, { is_rotation_leave: false, sort_order: group.sort_order + 1 })
  })
  for (const organization of await transaction.table<Organization>('organizations').toArray()) {
    const group = parsedRow('leave_type_groups', {
      id: crypto.randomUUID(),
      organization_id: organization.id,
      name: names.group,
      is_rotation_leave: true,
      sort_order: 0,
      created_at: now,
      created_by: null,
      updated_at: now,
      updated_by: null,
      version: 1,
      archived_at: null,
    })
    await groups.add(group)
    await transaction.table('leave_types').add(
      parsedRow('leave_types', {
        id: crypto.randomUUID(),
        organization_id: organization.id,
        group_id: group.id,
        name: names.type,
        color_key: FIRST_ROTATION_LEAVE_COLOR,
        icon_key: null,
        availability_effect: AvailabilityEffect.enum.unavailable,
        requires_reason: false,
        sort_order: 0,
        created_at: now,
        created_by: null,
        updated_at: now,
        updated_by: null,
        version: 1,
        archived_at: null,
      }),
    )
  }
}

type NumberedEvent = Pick<TableRow<'leave_events'>, 'id' | 'organization_id' | 'created_at' | 'change_seq'>
type SeenConfirmation = Pick<TableRow<'report_confirmations'>, 'organization_id' | 'confirmed_at' | 'seen_seq'>

/**
 * The existing events are numbered per organization by (`created_at`, `id`) from 1; memberships start at 0, the
 * column's default, with no write of their own; a confirmation has seen the last event created by its time; the
 * counter starts at the largest number (D-373).
 */
async function changeNumbers(transaction: Transaction): Promise<void> {
  const events = transaction.table<NumberedEvent>('leave_events')
  const ordered = (await events.toArray()).sort(
    (a, b) => compareInstants(a.created_at, b.created_at) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )
  const last = new Map<string, number>()
  const numbered = new Map<string, { at: NumberedEvent['created_at']; seq: number }[]>()
  for (const event of ordered) {
    const seq = (last.get(event.organization_id) ?? 0) + 1
    last.set(event.organization_id, seq)
    event.change_seq = seq
    numbered.set(event.organization_id, [
      ...(numbered.get(event.organization_id) ?? []),
      { at: event.created_at, seq },
    ])
  }
  await events.bulkPut(ordered)
  await transaction.table('unit_memberships').toCollection().modify({ change_seq: 0 })
  await transaction
    .table<SeenConfirmation>('report_confirmations')
    .toCollection()
    .modify((row: SeenConfirmation) => {
      const seen = (numbered.get(row.organization_id) ?? []).filter(
        (event) => compareInstants(event.at, row.confirmed_at) <= 0,
      )
      row.seen_seq = Math.max(0, ...seen.map((event) => event.seq))
    })
  const organizations = await transaction.table<Pick<Organization, 'id'>>('organizations').toArray()
  await transaction
    .table('change_counters')
    .bulkPut(organizations.map((row) => changeCounterStart(row.id, last.get(row.id))))
}

/** The IndexedDB store, which a test closes when it is done. */
export interface LocalStore extends Store {
  close(): void
}

export function openDatabase(name: string, time: TimeSource, names: RotationLeaveNames): LocalStore {
  const database = new Dexie(name)
  // Tables added after version 6 are declared at their own version, so an older store creates them on upgrade.
  const {
    report_confirmations: confirmations,
    push_subscriptions: subscriptions,
    change_counters: counters,
    leave_notes: notes,
    push_summaries: summaries,
    announcements,
    announcement_reads: reads,
    sheet_links,
    sheet_people,
    sheet_rows,
    ...earlier
  } = STORES
  const before = { ...earlier, soldier_tags: VERSION_2_SOLDIER_TAGS }
  database.version(1).stores({ ...before, soldier_accounts: VERSION_1_ACCOUNTS })
  database.version(2).stores(before)
  // Format 3 (D-221): the stored rows take the new columns' values, persistent and open.
  database
    .version(3)
    .stores({ [MOVING_SOLDIER_TAGS]: 'id' })
    .upgrade(async (transaction) => {
      const held = await transaction.table('soldier_tags').toArray()
      await transaction
        .table(MOVING_SOLDIER_TAGS)
        .bulkAdd(held.map((row: object) => ({ ...row, id: crypto.randomUUID(), deployment_id: null })))
      await transaction.table('tag_categories').toCollection().modify({ default_lifetime: 'persistent' })
      await transaction.table('deployments').toCollection().modify({ closed_at: null, closed_by: null })
    })
  database.version(4).stores({ soldier_tags: null })
  database
    .version(5)
    .stores({ soldier_tags: STORES.soldier_tags })
    .upgrade(async (transaction) => {
      await transaction.table('soldier_tags').bulkAdd(await transaction.table(MOVING_SOLDIER_TAGS).toArray())
    })
  database.version(6).stores({ [MOVING_SOLDIER_TAGS]: null })
  // The daily report's confirmations, a rotation's report owner, none named before, and who approves leaves may
  // confirm the report, as the server's migration grants (D-293).
  database
    .version(7)
    .stores({ report_confirmations: confirmations })
    .upgrade(async (transaction) => {
      await transaction.table('deployments').toCollection().modify({ report_owner_id: null })
      const permissions = transaction.table<{ role_id: string; organization_id: string; resource: string; action: string }>('role_permissions')
      const approving = (await permissions.toArray()).filter((row) => row.resource === 'leaves' && row.action === 'approve')
      await permissions.bulkPut(approving.map((row) => ({ ...row, resource: 'day_reports', action: 'confirm' })))
    })
  database.version(8).upgrade((transaction) => oneRoot(transaction, time))
  database.version(9).upgrade((transaction) => rotationLeave(transaction, time, names))
  // Phone notifications of this browser's soldiers (D-351).
  database.version(10).stores({ push_subscriptions: subscriptions })
  // Commit-ordered change numbers (D-373), as the server's migration gives them.
  database
    .version(11)
    .stores({ change_counters: counters })
    .upgrade((transaction) => changeNumbers(transaction))
  // Who views leaves sees who of their own unit is on base today, as the server's migration grants (D-478).
  database.version(12).upgrade(async (transaction) => {
    const permissions = transaction.table<{ role_id: string; organization_id: string; resource: string; action: string }>('role_permissions')
    const viewing = (await permissions.toArray()).filter((row) => row.resource === 'leaves' && row.action === 'view')
    await permissions.bulkPut(viewing.map((row) => ({ ...row, resource: 'presence', action: 'view' })))
  })
  // What who declined a request wrote for themself (D-534).
  database.version(13).stores({ leave_notes: notes })
  // Messages to the unit's people (D-576), and the days whose summary went out (D-572), which only a server sends.
  database.version(14).stores({ announcements, announcement_reads: reads, push_summaries: summaries })
  // The sync to the company's sheet (D-600), which only a server runs.
  database.version(15).stores({ sheet_links, sheet_people, sheet_rows })
  // Roles as templates (D-610): over whom each is given where that is the same everywhere, as the server's migration says it.
  database.version(DATABASE_VERSION).upgrade((transaction) => accessTemplates(transaction))
  return {
    transaction: (mode, tables, work) => database.transaction(mode, [...tables], work),
    table: (name) => database.table(name),
    close: () => database.close(),
  }
}
