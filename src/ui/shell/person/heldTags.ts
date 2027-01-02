import type { TagId } from '@contracts'
import { shownTag, type CardTags, type ShownTag } from '@logic'

/** What a group of the card holds, as its chips show it. */
export function heldOf(group: CardTags['groups'][number], selected: readonly TagId[]): readonly ShownTag[] {
  return group.choices.flatMap(({ tag }) => (selected.includes(tag.id) ? [shownTag(tag, group.category)] : []))
}
