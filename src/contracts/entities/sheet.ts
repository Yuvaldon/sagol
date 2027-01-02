import { z } from 'zod'
import { LeaveId, OrganizationId, SheetLinkId, SheetPersonId, SoldierId } from '../common/ids'
import { CalendarDate, Timestamp, label } from '../common/scalars'
import { SheetFailure, SheetRowStatus } from '../enums'

// The sync to the company's sheet (D-600): one link, whom each soldier is there, what was last written for each leave, and
// what the last check found. The leaves themselves are the truth, so what waits to be written is derived and never stored.

/** The longest name a sheet's list may hold. */
export const SHEET_NAME_MAX_LENGTH = 200

/** What one row of the sheet says of a leave. NULL dates: the row holds none that reads as a date. */
export const SheetRowFacts = z.object({
  name: z.string(),
  start_date: CalendarDate.nullable(),
  end_date: CalendarDate.nullable(),
  status: SheetRowStatus,
})
export type SheetRowFacts = z.infer<typeof SheetRowFacts>

/**
 * One thing a run would do to the sheet, as the dry run lists it. `adopt` gives a row written by hand the leave's id and
 * nothing else; `adopt_days` also gives it the leave's days, and `from` holds the ones it has. `mark` sets the soldier as
 * there on every day no row says otherwise.
 */
export const SheetStep = z.discriminatedUnion('kind', [
  z.object({ kind: z.enum(['add', 'adopt', 'cancel']), soldier_id: SoldierId, start_date: CalendarDate, end_date: CalendarDate }),
  z.object({
    kind: z.enum(['adopt_days', 'change']),
    soldier_id: SoldierId,
    start_date: CalendarDate,
    end_date: CalendarDate,
    from: z.object({ start_date: CalendarDate.nullable(), end_date: CalendarDate.nullable() }),
  }),
  z.object({ kind: z.literal('mark'), soldier_id: SoldierId }),
])
export type SheetStep = z.infer<typeof SheetStep>

/** One way the sheet differs from the app, which a run leaves for a person to settle. */
export const SheetDifference = z.discriminatedUnion('kind', [
  /** Days the board reads otherwise than the app; `away` is what the app says. */
  z.object({ kind: z.literal('days'), soldier_id: SoldierId, start_date: CalendarDate, end_date: CalendarDate, away: z.boolean() }),
  /** A row of ours was changed by hand: `found` is what it says now, NULL once it was deleted. */
  z.object({ kind: z.literal('row'), soldier_id: SoldierId, leave_id: LeaveId, start_date: CalendarDate, end_date: CalendarDate, found: SheetRowFacts.nullable() }),
  /** The soldier is no longer set as there on every day. */
  z.object({ kind: z.literal('unmarked'), soldier_id: SoldierId }),
  /** The sheet does not count the soldier as called up, so its board is empty for them. */
  z.object({ kind: z.literal('not_called_up'), soldier_id: SoldierId }),
  /** The name the soldier was matched to is no longer in the sheet's list. */
  z.object({ kind: z.literal('name_gone'), soldier_id: SoldierId }),
  /** Someone else's row that stood there right before a write and not right after it. */
  z.object({ kind: z.literal('lost_row'), found: SheetRowFacts }),
])
export type SheetDifference = z.infer<typeof SheetDifference>

/** `sheet_links`: the organization's one link to a sheet, and the state its last run left. */
export const SheetLink = z.object({
  id: SheetLinkId,
  organization_id: OrganizationId,
  /** The file as its service names it: a link never goes on writing into another one. */
  sheet_id: label(100),
  /** FALSE = paused: nothing is written, and what changed waits. */
  is_active: z.boolean(),
  /** When it first wrote; NULL until someone saw the dry run and started it. */
  started_at: Timestamp.nullable(),
  /** The names in the sheet's list, as last read. */
  names: z.array(z.string()),
  /** What a run would do now, listed while the link is paused. */
  steps: z.array(SheetStep),
  differences: z.array(SheetDifference),
  failure: SheetFailure.nullable(),
  failing_since: Timestamp.nullable(),
  /** When a run last finished reading the sheet. */
  checked_at: Timestamp.nullable(),
  /** When every day of every soldier was last read as equal. */
  equal_at: Timestamp.nullable(),
  /** A run was asked for while another went on. */
  asked_at: Timestamp.nullable(),
  /** One run at a time: the one that goes on holds the link until then. */
  leased_until: Timestamp.nullable(),
  created_at: Timestamp,
  created_by: SoldierId,
  /** Who last started, paused or matched. */
  changed_at: Timestamp,
  changed_by: SoldierId,
})
export type SheetLink = z.infer<typeof SheetLink>

/** `sheet_people`: whom a soldier is in the sheet. A NULL name: nobody, as someone chose. */
export const SheetPerson = z.object({
  id: SheetPersonId,
  organization_id: OrganizationId,
  soldier_id: SoldierId,
  sheet_name: label(SHEET_NAME_MAX_LENGTH).nullable(),
  /** The app set them as there on every day, so a change of it is someone else's. */
  is_marked: z.boolean(),
  /** Someone asked that the next run write what the app says over what was changed by hand. */
  is_overruled: z.boolean(),
})
export type SheetPerson = z.infer<typeof SheetPerson>

/** `sheet_rows`: what was last written for one leave, which tells a change of ours from someone else's. */
export const SheetRow = z.object({
  leave_id: LeaveId,
  organization_id: OrganizationId,
  sheet_name: label(SHEET_NAME_MAX_LENGTH),
  start_date: CalendarDate,
  end_date: CalendarDate,
  status: SheetRowStatus,
  written_at: Timestamp,
  /** What was being written when last heard: a run that was cut may have written it or not. NULL once it is known. */
  sending: SheetRowFacts.nullable(),
})
export type SheetRow = z.infer<typeof SheetRow>

/** What an administrator sees of the sync. `link` NULL: a sheet is offered here and nobody linked it yet. */
export const SheetOverview = z.object({
  link: SheetLink.nullable(),
  people: z.array(SheetPerson),
  /** Who serves and was not matched to a name or to nobody. */
  unmatched: z.array(SoldierId),
  /** The instant the answer was read, for the age of the last check. */
  read_at: Timestamp,
})
export type SheetOverview = z.infer<typeof SheetOverview>

