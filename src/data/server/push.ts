import {
  NotificationPace,
  PUSH_MESSAGE,
  PushPayload,
  SoldierPreferences,
  type AuthIdentity,
  type DataChange,
  type Leave,
  type LeaveId,
  type OrganizationId,
  type PushSubscriptionRecord,
  type SoldierId,
  type TableName,
  type TableRow,
  type TimeSource,
  type Timestamp,
} from '@contracts'
import { NOTIFICATIONS } from '@config'
import {
  isAnswer,
  isRotationLeaveType,
  isClosedRotation,
  pushPayloadOf,
  pushRecipients,
  readersOf,
  summaryDue,
  summaryRecipients,
  heardKinds,
  toldEvents,
  waitsForAnswer,
  type PolicyContext,
  type PushAudience,
  type PushCommandEffect,
  type PushRecipient,
} from '@domain'
import { parsedRow } from '../local/failure'
import { resolveSession } from '../local/session'
import { loadPolicySnapshot } from '../local/snapshot'
import { tableOf, type Store } from '../local/store'
import type { Transact } from './gateway'
import { createPostgresStore, type StoreCatalog } from './postgresStore'

// The push dispatch (D-354): after a call committed, who gets a push about what it wrote (D-355), sent through the
// `PushSender` port. Best effort: it never throws, and nothing it does changes the call's answer.

/** One browser install, as the push service knows it. */
export type PushDevice = Pick<PushSubscriptionRecord, 'endpoint' | 'p256dh' | 'auth'>

/**
 * Sends one encrypted push. Answers `gone` when the push service says the install no longer exists (404 or 410), so
 * its row goes; throws on any other failure.
 */
export interface PushSender {
  send(device: PushDevice, payload: PushPayload): Promise<'sent' | 'gone'>
}

export interface PushDispatchDependencies {
  readonly transact: Transact
  readonly catalog: StoreCatalog
  readonly time: TimeSource
  readonly sender: PushSender
  /** Settles after so many milliseconds: an answer may still be taken back (D-529). */
  readonly wait: (milliseconds: number) => Promise<void>
  /** The function's log: counts and codes only, never an endpoint or a payload (D-335). */
  readonly log: (line: string) => void
}

/** One committed call: who made it, and what it changed. */
export interface CommittedCall {
  readonly identity: AuthIdentity
  /** The soldier an administrator looked as when they made it (D-507); NULL for a call of one's own. */
  readonly viewAs: SoldierId | null
  readonly changes: readonly DataChange[]
}

/** What a call may write that is news to anyone. */
const NEWS_TABLES: readonly TableName[] = ['leave_events', 'leave_comments', 'announcements']

const READ_TABLES: readonly TableName[] = [
  'leaves',
  'leave_types',
  'leave_type_groups',
  'announcements',
  'leave_events',
  'leave_comments',
  'soldier_preferences',
  'push_subscriptions',
  'organizations',
  'units',
  'soldiers',
  'command_ranks',
  'deployments',
  'seniority_overrides',
  'unit_memberships',
  'soldier_accounts',
  'roles',
  'role_permissions',
  'rank_role_bindings',
  'access_grants',
]

interface Delivery {
  readonly subscriptionId: PushSubscriptionRecord['id']
  readonly device: PushDevice
  readonly payload: PushPayload
}

function idsOf(changes: readonly DataChange[], table: TableName): string[] {
  return [...new Set(changes.filter((change) => change.table === table).flatMap((change) => change.ids))]
}

async function rowsById<T extends TableName>(store: Store, table: T, ids: readonly string[]): Promise<TableRow<T>[]> {
  const rows = await Promise.all(ids.map((id) => tableOf(store, table).get(id)))
  return rows.filter((row) => row !== undefined).map((row) => parsedRow(table, row))
}

/**
 * The events of the call that are news, once its answers can no longer be taken back unheard (D-529). The dispatch has waited
 * for them: what is left out is what was taken back meanwhile, by every other step of their leaves.
 */
async function newsOf(store: Store, call: CommittedCall): Promise<TableRow<'leave_events'>[]> {
  const written = await rowsById(store, 'leave_events', idsOf(call.changes, 'leave_events'))
  const leaveIds = [...new Set(written.map((event) => event.leave_id))]
  const steps = await Promise.all(leaveIds.map((id) => tableOf(store, 'leave_events').where('leave_id').equals(id).toArray()))
  const all = steps.flat().map((row) => parsedRow('leave_events', row))
  const told = new Set(toldEvents(all, { now: null, holdMs: NOTIFICATIONS.answerHoldMs }).events.map((event) => event.id))
  return written.filter((event) => told.has(event.id))
}

/** Who can get a push now: the committed policy, and the installs of each soldier. */
interface Installs {
  readonly context: PolicyContext
  readonly devicesOf: ReadonlyMap<SoldierId, readonly PushSubscriptionRecord[]>
}

async function installsOf(store: Store, organizationId: OrganizationId, now: Timestamp): Promise<Installs> {
  const { context } = await loadPolicySnapshot(store, organizationId, now)
  const rows = await tableOf(store, 'push_subscriptions').where('organization_id').equals(organizationId).toArray()
  const devicesOf = new Map<SoldierId, PushSubscriptionRecord[]>()
  for (const row of rows) {
    const subscription = parsedRow('push_subscriptions', row)
    devicesOf.set(subscription.soldier_id, [...(devicesOf.get(subscription.soldier_id) ?? []), subscription])
  }
  return { context, devicesOf }
}

/** What the recipients of `decide` chose to hear of: asked with every choice open, then only theirs are read (D-358). */
async function chosen(store: Store, { context, devicesOf }: Installs, decide: (audience: PushAudience) => PushRecipient[]): Promise<PushRecipient[]> {
  const open = { policy: context, wants: () => true, subscribed: new Set(devicesOf.keys()), soonDays: NOTIFICATIONS.soonDays }
  const candidates = [NotificationPace.enum.each, NotificationPace.enum.dynamic].flatMap((pace) => decide({ ...open, paceOf: () => pace }))
  const choices = new Map<SoldierId, SoldierPreferences['notifications']>()
  for (const soldierId of new Set(candidates.map((candidate) => candidate.soldier_id))) {
    const stored = await tableOf(store, 'soldier_preferences').get(soldierId)
    choices.set(soldierId, SoldierPreferences.parse(stored === undefined ? {} : parsedRow('soldier_preferences', stored).preferences).notifications)
  }
  const defaults = SoldierPreferences.parse({}).notifications
  return decide({
    ...open,
    wants: (soldierId, kind) => heardKinds(choices.get(soldierId) ?? defaults, NOTIFICATIONS.perKind)[kind],
    paceOf: (soldierId) => (choices.get(soldierId) ?? defaults).awaiting_pace,
  })
}

async function nameOf(store: Store, soldierId: SoldierId): Promise<string> {
  const stored = await tableOf(store, 'soldiers').get(soldierId)
  const soldier = stored === undefined ? null : parsedRow('soldiers', stored)
  return soldier === null ? '' : `${soldier.first_name} ${soldier.last_name}`
}

/** One payload to every install of one soldier. */
function deliveriesTo({ devicesOf }: Installs, soldierId: SoldierId, payload: unknown): Delivery[] {
  // The worker shows only what the contract accepts (D-357): a payload it would drop is not sent at all.
  const built = PushPayload.safeParse(payload)
  if (!built.success) return []
  return (devicesOf.get(soldierId) ?? []).map(({ id, endpoint, p256dh, auth }) => ({ subscriptionId: id, device: { endpoint, p256dh, auth }, payload: built.data }))
}

/** What each recipient is told, about the first of its leaves. */
async function requestDeliveries(store: Store, installs: Installs, recipients: readonly PushRecipient[], leaves: ReadonlyMap<LeaveId, Leave>): Promise<Delivery[]> {
  const deliveries: Delivery[] = []
  for (const recipient of recipients) {
    const first = recipient.leave_ids[0]
    const leave = first === undefined ? undefined : leaves.get(first)
    if (leave === undefined) continue
    deliveries.push(...deliveriesTo(installs, recipient.soldier_id, pushPayloadOf(recipient, leave, await nameOf(store, leave.soldier_id))))
  }
  return deliveries
}

/** The turns of a rotation among the leaves (D-573). */
async function turnsOf(store: Store, organizationId: OrganizationId, leaves: readonly Leave[]): Promise<Set<LeaveId>> {
  const types = new Map((await rowsById(store, 'leave_types', [...new Set(leaves.map((leave) => leave.leave_type_id))])).map((type) => [type.id, type]))
  const groups = (await tableOf(store, 'leave_type_groups').where('organization_id').equals(organizationId).toArray()).map((row) => parsedRow('leave_type_groups', row))
  return new Set(leaves.filter((leave) => isRotationLeaveType(types.get(leave.leave_type_id), groups)).map((leave) => leave.id))
}

/** Everything the pushes of one call need, from one read of the committed state. */
async function deliveriesOf(store: Store, call: CommittedCall, time: TimeSource): Promise<Delivery[]> {
  const now = time.now()
  const still = { subscribe: () => () => undefined }
  const session = await resolveSession({
    database: store,
    time,
    identity: { current: () => call.identity, ...still },
    ...(call.viewAs === null ? {} : { viewAs: { current: () => call.viewAs, ...still } }),
  })
  if (session.status !== 'linked') return []
  const events = await newsOf(store, call)
  const comments = await rowsById(store, 'leave_comments', idsOf(call.changes, 'leave_comments'))
  // A message is news when it is sent: by its reader and when taken back it changes too (D-576).
  const messages = (await rowsById(store, 'announcements', idsOf(call.changes, 'announcements'))).filter(
    (message) => message.author_id === session.soldier_id && message.archived_at === null,
  )
  if (events.length === 0 && comments.length === 0 && messages.length === 0) return []
  const installs = await installsOf(store, session.organization_id, now)

  const told: Delivery[] = []
  if (messages.length > 0) {
    const accounts = (await tableOf(store, 'soldier_accounts').where('organization_id').equals(session.organization_id).toArray()).map((row) => parsedRow('soldier_accounts', row))
    const joined = new Map(accounts.filter((account) => account.revoked_at === null).map((account) => [account.soldier_id, account.linked_at]))
    for (const message of messages) {
      const payload = { kind: PUSH_MESSAGE, author_name: await nameOf(store, message.author_id) }
      told.push(...readersOf(message, joined).flatMap((soldierId) => deliveriesTo(installs, soldierId, payload)))
    }
  }

  const leaveIds = [...new Set([...events, ...comments].map((row) => row.leave_id))]
  const leaves = new Map((await rowsById(store, 'leaves', leaveIds)).map((leave) => [leave.id, leave]))
  const turns = await turnsOf(store, session.organization_id, [...leaves.values()])
  const effect: PushCommandEffect = { actorId: session.soldier_id, leaves, turns, events, comments }
  const recipients = await chosen(store, installs, (audience) => pushRecipients(effect, audience))
  return [...told, ...(await requestDeliveries(store, installs, recipients, leaves))]
}

/** Sends, at most so many at once, and forgets the installs the push service no longer knows. */
async function sendAll({ transact, catalog, sender }: Pick<PushDispatchDependencies, 'transact' | 'catalog' | 'sender'>, all: readonly Delivery[], write: (line: Record<string, unknown>) => void): Promise<void> {
  if (all.length === 0) return
  const deliveries = all.slice(0, NOTIFICATIONS.maxPushesPerCommand)
  if (all.length > deliveries.length) write({ skipped: all.length - deliveries.length })
  const outcomes = await Promise.allSettled(deliveries.map((delivery) => sender.send(delivery.device, delivery.payload)))
  const gone = deliveries.filter((_, index) => {
    const outcome = outcomes[index]
    return outcome?.status === 'fulfilled' && outcome.value === 'gone'
  })
  const failed = outcomes.filter((outcome) => outcome.status === 'rejected').length
  if (gone.length > 0) {
    // Its own short transaction: a dead install is forgotten whatever the rest did.
    await transact(async (client) => {
      const store = createPostgresStore(client, catalog)
      await tableOf(store, 'push_subscriptions').bulkDelete(gone.map((delivery) => delivery.subscriptionId))
    })
  }
  write({ sent: deliveries.length - gone.length - failed, gone: gone.length, failed })
}

const logged = (log: PushDispatchDependencies['log']) => (line: Record<string, unknown>) => {
  log(JSON.stringify({ push: line }))
}

export function createPushDispatch(dependencies: PushDispatchDependencies) {
  const { transact, catalog, time, wait, log } = dependencies
  const write = logged(log)
  return async function dispatch(call: CommittedCall): Promise<void> {
    try {
      if (NEWS_TABLES.every((table) => idsOf(call.changes, table).length === 0)) return
      const answers = await transact(async (client) => {
        const store = createPostgresStore(client, catalog)
        return store.transaction('r', ['leave_events'], async () => (await rowsById(store, 'leave_events', idsOf(call.changes, 'leave_events'))).some(isAnswer))
      })
      if (answers) await wait(NOTIFICATIONS.answerHoldMs)
      const all = await transact(async (client) => {
        const store = createPostgresStore(client, catalog)
        return store.transaction('r', READ_TABLES, () => deliveriesOf(store, call, time))
      })
      await sendAll(dependencies, all, write)
    } catch {
      write({ code: 'dispatch_failed' })
    }
  }
}

/** The summary of every organization whose hour it is and whose day's has not gone out, marked as sent in the same transaction. */
async function summariesOf(store: Store, now: Timestamp): Promise<Delivery[]> {
  const deliveries: Delivery[] = []
  for (const stored of await tableOf(store, 'organizations').toArray()) {
    const { id, timezone } = parsedRow('organizations', stored)
    const day = summaryDue({ timezone, now, hour: NOTIFICATIONS.summaryHour, windowHours: NOTIFICATIONS.summaryWindowHours })
    if (day === null) continue
    const sent = await tableOf(store, 'push_summaries').where('organization_id').equals(id).toArray()
    if (sent.some((row) => row.day === day)) continue
    await tableOf(store, 'push_summaries').add(parsedRow('push_summaries', { id: crypto.randomUUID(), organization_id: id, day, sent_at: now }))
    const rows = await tableOf(store, 'leaves').where('organization_id').equals(id).toArray()
    const soldiers = await tableOf(store, 'soldiers').where('organization_id').equals(id).toArray()
    const rotations = await tableOf(store, 'deployments').where('organization_id').equals(id).toArray()
    // What nobody can answer any more is not asked for every evening: a soldier who left, and a rotation that was closed.
    const gone = new Set(soldiers.map((row) => parsedRow('soldiers', row)).filter(({ archived_at }) => archived_at !== null).map((soldier) => soldier.id))
    const closed = new Set(rotations.map((row) => parsedRow('deployments', row)).filter(isClosedRotation).map((rotation) => rotation.id))
    const waiting = rows.map((row) => parsedRow('leaves', row)).filter((leave) => waitsForAnswer(leave) && !gone.has(leave.soldier_id) && !closed.has(leave.deployment_id))
    if (waiting.length === 0) continue
    const installs = await installsOf(store, id, now)
    const recipients = await chosen(store, installs, (audience) => summaryRecipients(waiting, audience))
    deliveries.push(...(await requestDeliveries(store, installs, recipients, new Map(waiting.map((leave) => [leave.id, leave])))))
  }
  return deliveries
}

/**
 * The day's summary of what still waits for an answer (D-572). A job knocks every hour, and this alone decides whether it is
 * the hour and whether the day's went out already: a knock at any other time, by anyone, does nothing.
 */
export function createPushSummary(dependencies: Omit<PushDispatchDependencies, 'wait'>) {
  const { transact, catalog, time, log } = dependencies
  const write = logged(log)
  return async function summarize(): Promise<void> {
    try {
      const all = await transact(async (client) => {
        const store = createPostgresStore(client, catalog)
        return store.transaction('rw', [...READ_TABLES, 'push_summaries'], () => summariesOf(store, time.now()))
      })
      await sendAll(dependencies, all, write)
    } catch {
      write({ code: 'summary_failed' })
    }
  }
}
