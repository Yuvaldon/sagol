import { CalendarDate, SoldierId } from '@contracts'
import { z } from 'zod'

// The marks of a phone's timeline as the address holds them (D-511); what they do is in `mark.ts`.

/** The search param `mark`. */
export const BoardMark = z
  .object({ soldier_id: SoldierId.optional(), day: CalendarDate.optional() })
  .refine((mark) => mark.soldier_id !== undefined || mark.day !== undefined)
export type BoardMark = z.infer<typeof BoardMark>
