import { z } from 'zod'
import { SheetLinkId, SoldierId } from '../common/ids'
import { SheetPerson } from '../entities/sheet'

// The sync to the company's sheet (D-600), of an administrator alone.

/** Links the organization to the sheet this deploy offers. It starts paused: first it only reads, and lists what it would write. */
export const LinkSheetInput = z.strictObject({ id: SheetLinkId })
export type LinkSheetInput = z.infer<typeof LinkSheetInput>

/** Whom a soldier is in the sheet; NULL is nobody. */
export const MatchSheetPersonInput = z.strictObject(SheetPerson.pick({ soldier_id: true, sheet_name: true }).shape)
export type MatchSheetPersonInput = z.infer<typeof MatchSheetPersonInput>

/** Starts, pauses or goes on. */
export const SetSheetActiveInput = z.strictObject({ is_active: z.boolean() })
export type SetSheetActiveInput = z.infer<typeof SetSheetActiveInput>

/** Writes what the app says of a soldier over what was changed by hand. */
export const OverruleSheetInput = z.strictObject({ soldier_id: SoldierId })
export type OverruleSheetInput = z.infer<typeof OverruleSheetInput>
