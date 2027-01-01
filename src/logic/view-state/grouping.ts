import { BoardGroupKey } from '@config'
import { TagCategoryId, TagSelectionMode, type TagCategory } from '@contracts'
import { z } from 'zod'

// The grouping of a board and of the people, in the URL (D-452): no groups, the unit (D-105), the command rank, or a tag
// category. Absent, there are none (D-540): a list groups only when its reader asks for it.

export const BoardGrouping = z.union([z.object({ key: BoardGroupKey }).strict(), z.object({ category: TagCategoryId }).strict()])
export type BoardGrouping = z.infer<typeof BoardGrouping>

export const NO_GROUPING: BoardGrouping = { key: BoardGroupKey.enum.none }
export const UNIT_GROUPING: BoardGrouping = { key: BoardGroupKey.enum.unit }

export function sameGrouping(a: BoardGrouping, b: BoardGrouping): boolean {
  return 'key' in a ? 'key' in b && a.key === b.key : 'category' in b && a.category === b.category
}

/** Whether a category can group the rows: live and `single`, so each soldier sits in one group (D-452). */
export function groupsByCategory(category: Pick<TagCategory, 'selection_mode' | 'archived_at'>): boolean {
  return category.archived_at === null && category.selection_mode === TagSelectionMode.enum.single
}

/** Whether the rows are gathered under headings: the reader added a grouping, and it is applied. */
export function isGrouped(grouping: BoardGrouping): boolean {
  return !sameGrouping(grouping, NO_GROUPING)
}

/**
 * The grouping a list applies: the held one when it still reads, none otherwise. A category that is archived, no longer
 * `single` or unknown is held but not applied (D-452).
 */
export function appliedGrouping(
  held: BoardGrouping | undefined,
  categories: readonly Pick<TagCategory, 'id' | 'selection_mode' | 'archived_at'>[],
): BoardGrouping {
  if (held === undefined) return NO_GROUPING
  if ('key' in held) return held
  const category = categories.find((candidate) => candidate.id === held.category)
  return category !== undefined && groupsByCategory(category) ? held : NO_GROUPING
}
