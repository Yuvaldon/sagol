import { CalendarDate, SoldierId } from '@contracts'
import { z } from 'zod'

// The marks of a phone's timeline as the address holds them (D-511); what they do is in `mark.ts`.

/** Who a marked day shows (D-515): who is present on it, or who is away. */
export const DayPresence = z.enum(['present', 'away'])
export type DayPresence = z.infer<typeof DayPresence>

/** The search param `mark`. `only`: the rows of the marked day's present or away alone; it stands on a day. */
export const BoardMark = z
  .object({ soldier_id: SoldierId.optional(), day: CalendarDate.optional(), only: DayPresence.optional() })
  .refine((mark) => mark.day !== undefined || (mark.soldier_id !== undefined && mark.only === undefined))
export type BoardMark = z.infer<typeof BoardMark>
