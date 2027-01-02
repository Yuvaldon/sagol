import { z } from 'zod'
import { AnnouncementId } from '../common/ids'
import { Announcement } from '../entities/announcements'

// A message of an administrator (D-576). The id is the caller's, so a command sent twice is one message (D-044).

export const SendAnnouncementInput = z.strictObject(Announcement.pick({ id: true, soldier_id: true, body: true }).shape)
export type SendAnnouncementInput = z.infer<typeof SendAnnouncementInput>

/** One's own "I read it", or the sender's taking back. */
export const AnnouncementRef = z.strictObject({ id: AnnouncementId })
export type AnnouncementRef = z.infer<typeof AnnouncementRef>
