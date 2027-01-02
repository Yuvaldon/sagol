import {
  AnnouncementRef,
  IssueCode,
  SendAnnouncementInput,
  SentAnnouncement,
  UnreadAnnouncement,
  type Announcement,
  type AnnouncementId,
  type DataCommands,
  type DataRepositories,
  type SoldierId,
  type TableName,
} from '@contracts'
import { compareInstants, isAddressedTo, mayAnnounce, namedOf, readersOf, unreadAnnouncements } from '@domain'
import { loadActorScope, type ActorScope } from './actor'
import type { LocalDependencies } from './dependencies'
import { asResult, fail, failValidation, parseInput, parsedRow } from './failure'
import { requireOwnSession } from './session'
import { POLICY_TABLES } from './snapshot'
import { tableOf, type Store } from './store'

// Messages of an administrator to the unit's people (D-576). Only an administrator sends one, sees who read it and takes
// it back; a reader is answered with their own unread messages alone.

const ANNOUNCEMENT_TABLES: readonly TableName[] = [...POLICY_TABLES, 'announcements', 'announcement_reads']

async function rowsOf<T extends 'announcements' | 'announcement_reads' | 'soldier_accounts'>(database: Store, table: T, scope: ActorScope) {
  const rows = await tableOf(database, table).where('organization_id').equals(scope.organization_id).toArray()
  return rows.map((row) => parsedRow(table, row))
}

/** The soldiers who can enter the app now, and when each joined. */
async function joinedOf(database: Store, scope: ActorScope): Promise<Map<SoldierId, string>> {
  const accounts = await rowsOf(database, 'soldier_accounts', scope)
  return new Map(accounts.filter((account) => account.revoked_at === null).map((account) => [account.soldier_id, account.linked_at]))
}

async function announcementOf(database: Store, scope: ActorScope, id: AnnouncementId): Promise<Announcement> {
  const stored = await tableOf(database, 'announcements').get(id)
  if (stored === undefined || stored.organization_id !== scope.organization_id) return fail({ code: 'not_found' })
  return parsedRow('announcements', stored)
}

export function createAnnouncementRepository(dependencies: LocalDependencies): DataRepositories['announcements'] {
  const { database } = dependencies
  return {
    unread: () =>
      asResult(() =>
        database.transaction('r', ANNOUNCEMENT_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          const waiting = unreadAnnouncements(await rowsOf(database, 'announcements', scope), {
            soldierId: scope.soldier_id,
            joined: (await joinedOf(database, scope)).get(scope.soldier_id) ?? null,
            reads: await rowsOf(database, 'announcement_reads', scope),
          })
          return Promise.all(
            waiting.map(async ({ id, body, created_at, author_id }) => {
              const author = await tableOf(database, 'soldiers').get(author_id)
              return UnreadAnnouncement.parse({ id, body, created_at, author_name: author === undefined ? '' : `${author.first_name} ${author.last_name}` })
            }),
          )
        }),
      ),
    sent: () =>
      asResult(() =>
        database.transaction('r', ANNOUNCEMENT_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          if (!mayAnnounce(scope.context, scope.soldier_id)) return fail({ code: 'forbidden' })
          const reads = await rowsOf(database, 'announcement_reads', scope)
          const joined = await joinedOf(database, scope)
          return (await rowsOf(database, 'announcements', scope))
            .filter((one) => one.archived_at === null)
            .toSorted((a, b) => compareInstants(b.created_at, a.created_at))
            .map((one) => {
              const read = new Set(reads.filter((row) => row.announcement_id === one.id).map((row) => row.soldier_id))
              // Who read it counts also after they left the app.
              const readers = new Set([...read, ...readersOf(one, joined)])
              return SentAnnouncement.parse({ ...one, read_count: read.size, reader_count: readers.size })
            })
        }),
      ),
  }
}

export function createAnnouncementCommands(dependencies: LocalDependencies): DataCommands['announcements'] {
  const { database, changes } = dependencies
  return {
    send: (raw) =>
      asResult(async () => {
        const input = parseInput(SendAnnouncementInput, raw)
        const written = await database.transaction('rw', ANNOUNCEMENT_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          if (!mayAnnounce(scope.context, scope.soldier_id)) return fail({ code: 'forbidden' })
          if ((await tableOf(database, 'announcements').get(input.id)) !== undefined) {
            return failValidation([{ path: ['id'], code: IssueCode.enum.already_exists }])
          }
          const named = namedOf(input) ?? []
          const people = await Promise.all(named.map((id) => tableOf(database, 'soldiers').get(id)))
          if (people.some((to) => to === undefined || to.organization_id !== scope.organization_id || to.archived_at !== null)) return fail({ code: 'not_found' })
          const announcement = parsedRow('announcements', {
            ...input,
            organization_id: scope.organization_id,
            author_id: scope.soldier_id,
            created_at: scope.now,
            archived_at: null,
          })
          await tableOf(database, 'announcements').add(announcement)
          return announcement
        })
        changes.publish([{ table: 'announcements', ids: [written.id] }])
        return written
      }),
    read: (raw) =>
      asResult(async () => {
        const input = parseInput(AnnouncementRef, raw)
        // An administrator who looks as the soldier sees the message, and it still waits for the soldier (D-507).
        await requireOwnSession(dependencies)
        const read = await database.transaction('rw', ANNOUNCEMENT_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          const announcement = await announcementOf(database, scope, input.id)
          if (!isAddressedTo(announcement, scope.soldier_id)) return fail({ code: 'not_found' })
          const reads = await rowsOf(database, 'announcement_reads', scope)
          if (reads.some((row) => row.announcement_id === announcement.id && row.soldier_id === scope.soldier_id)) return null
          const row = parsedRow('announcement_reads', {
            id: crypto.randomUUID(),
            organization_id: scope.organization_id,
            announcement_id: announcement.id,
            soldier_id: scope.soldier_id,
            read_at: scope.now,
          })
          await tableOf(database, 'announcement_reads').add(row)
          return row
        })
        // The message itself is what changed for who reads it and for who sent it: both ask for it again.
        if (read !== null) changes.publish([{ table: 'announcements', ids: [read.announcement_id] }])
        return null
      }),
    takeBack: (raw) =>
      asResult(async () => {
        const input = parseInput(AnnouncementRef, raw)
        const written = await database.transaction('rw', ANNOUNCEMENT_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          if (!mayAnnounce(scope.context, scope.soldier_id)) return fail({ code: 'forbidden' })
          const announcement = await announcementOf(database, scope, input.id)
          if (announcement.archived_at !== null) return announcement
          const after = parsedRow('announcements', { ...announcement, archived_at: scope.now })
          await tableOf(database, 'announcements').put(after)
          return after
        })
        changes.publish([{ table: 'announcements', ids: [written.id] }])
        return written
      }),
  }
}
