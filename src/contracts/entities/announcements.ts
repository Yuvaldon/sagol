import { z } from 'zod'
import { AnnouncementId, AnnouncementReadId, OrganizationId, PushSummaryId, SoldierId } from '../common/ids'
import { CalendarDate, Integer, Text, Timestamp } from '../common/scalars'

// A message of an administrator to the unit's people (D-576), and the day's summary of what awaits an answer (D-572).

/** The longest message: it is read in one window on a phone. */
export const ANNOUNCEMENT_MAX_LENGTH = 500

/**
 * `announcements`: one message to one soldier (`soldier_id`), to several (`soldier_ids`, D-585), or to everyone when both are
 * NULL. Taken back, never deleted.
 */
export const Announcement = z.object({
  id: AnnouncementId,
  organization_id: OrganizationId,
  author_id: SoldierId,
  soldier_id: SoldierId.nullable(),
  /** NULL for every message stored before it could name several. */
  soldier_ids: z.array(SoldierId).min(1).nullable().default(null),
  body: Text.trim().min(1).max(ANNOUNCEMENT_MAX_LENGTH),
  created_at: Timestamp,
  archived_at: Timestamp.nullable(),
})
export type Announcement = z.infer<typeof Announcement>

/** `announcement_reads`: that one soldier said they read it; with it the message comes no more. */
export const AnnouncementRead = z.object({
  id: AnnouncementReadId,
  organization_id: OrganizationId,
  announcement_id: AnnouncementId,
  soldier_id: SoldierId,
  read_at: Timestamp,
})
export type AnnouncementRead = z.infer<typeof AnnouncementRead>

/** A message that waits for its reader, as it is shown to them. */
export const UnreadAnnouncement = z.object({ ...Announcement.pick({ id: true, body: true, created_at: true }).shape, author_name: z.string() })
export type UnreadAnnouncement = z.infer<typeof UnreadAnnouncement>

/** A message as who sent it sees it: how many read it, of how many it is for and who can enter the app. */
export const SentAnnouncement = z.object({ ...Announcement.shape, read_count: Integer, reader_count: Integer })
export type SentAnnouncement = z.infer<typeof SentAnnouncement>

/** `push_summaries`: the day whose summary went out, so it goes once (D-572). */
export const PushSummary = z.object({
  id: PushSummaryId,
  organization_id: OrganizationId,
  day: CalendarDate,
  sent_at: Timestamp,
})
export type PushSummary = z.infer<typeof PushSummary>
