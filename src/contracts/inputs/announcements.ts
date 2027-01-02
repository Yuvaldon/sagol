import { z } from 'zod'
import { AnnouncementId } from '../common/ids'
import { Announcement } from '../entities/announcements'
import { IssueCode } from '../errors'
import { checkDistinct } from './common'

// A message of an administrator (D-576). The id is the caller's, so a command sent twice is one message (D-044).

export const SendAnnouncementInput = z
  .strictObject(Announcement.pick({ id: true, soldier_id: true, soldier_ids: true, body: true }).shape)
  .superRefine(({ soldier_id, soldier_ids }, ctx) => {
    if (soldier_ids === null) return
    checkDistinct(ctx, soldier_ids, (id) => id, ['soldier_ids'])
    // To one or to several, never both.
    if (soldier_id !== null) ctx.addIssue({ code: 'custom', message: IssueCode.enum.invalid_value, path: ['soldier_id'] })
  })
export type SendAnnouncementInput = z.infer<typeof SendAnnouncementInput>

/** One's own "I read it", or the sender's taking back. */
export const AnnouncementRef = z.strictObject({ id: AnnouncementId })
export type AnnouncementRef = z.infer<typeof AnnouncementRef>
