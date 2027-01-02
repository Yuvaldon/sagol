import type { Announcement, AnnouncementRead, SoldierId, Timestamp } from '@contracts'
import { isAdministrator, type PolicyContext } from '../policy'
import { compareInstants } from '../time'

// A message of an administrator to the unit's people (D-576): who may send one, and to whom it still comes.

/** Who may send a message, see who read it, and take it back. */
export function mayAnnounce(context: PolicyContext, soldierId: SoldierId): boolean {
  return isAdministrator(context, soldierId)
}

type Recipients = Pick<Announcement, 'soldier_id' | 'soldier_ids'>
type Addressed = Pick<Announcement, 'author_id' | 'archived_at'> & Recipients

/** Whom the message names, one or several (D-585); NULL for everyone. */
export function namedOf({ soldier_id, soldier_ids }: Recipients): readonly SoldierId[] | null {
  return soldier_id === null ? soldier_ids : [soldier_id]
}

/** Whether the message is for the soldier: it names them or it is to everyone, never to who sent it. */
export function isAddressedTo(announcement: Addressed, soldierId: SoldierId): boolean {
  return announcement.author_id !== soldierId && (namedOf(announcement)?.includes(soldierId) ?? true)
}

/** Whether a message to everyone was sent before the soldier joined: it is no news to who came after. */
function isBefore(announcement: Recipients & Pick<Announcement, 'created_at'>, joined: Timestamp | null): boolean {
  return joined !== null && namedOf(announcement) === null && compareInstants(announcement.created_at, joined) < 0
}

/** Whom the message is for, of the soldiers who can enter the app, by when each joined. */
export function readersOf(announcement: Announcement, joined: ReadonlyMap<SoldierId, Timestamp>): SoldierId[] {
  return [...joined].filter(([soldierId, at]) => isAddressedTo(announcement, soldierId) && !isBefore(announcement, at)).map(([soldierId]) => soldierId)
}

export interface AnnouncementReader {
  readonly soldierId: SoldierId
  /** When they joined the app; NULL reads every message. */
  readonly joined: Timestamp | null
  /** What they said they read. */
  readonly reads: readonly Pick<AnnouncementRead, 'announcement_id' | 'soldier_id'>[]
}

/** The messages that still wait for the soldier, the oldest first. */
export function unreadAnnouncements(announcements: readonly Announcement[], { soldierId, joined, reads }: AnnouncementReader): Announcement[] {
  const read = new Set(reads.filter((row) => row.soldier_id === soldierId).map((row) => row.announcement_id))
  return announcements
    .filter((one) => one.archived_at === null && isAddressedTo(one, soldierId) && !read.has(one.id) && !isBefore(one, joined))
    .toSorted((a, b) => compareInstants(a.created_at, b.created_at))
}
