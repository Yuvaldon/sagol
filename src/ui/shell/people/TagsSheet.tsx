import type { TagCategoryId, TagId } from '@contracts'
import { t } from '@i18n'
import { shownTag, type CardTags } from '@logic'
import { useState } from 'react'
import { StopDrawer } from '../../kit/StopDrawer'
import { TagChoice } from '../../kit/TagChip'
import { CategorySwitch } from '../../modules/tags/CategorySwitch'
import { DrawerAction } from '../../patterns/DrawerAction'

// Choosing a soldier's tags (D-547): one category at a time, by the same switch a tag is made with, and every tag of it in sight.
// A press holds a tag or lets it go; the edit it opened from is what saves.

const OF = ' '

export interface TagsSheetProps {
  readonly name: string
  readonly groups: CardTags['groups']
  readonly selectedOf: (group: CardTags['groups'][number]) => readonly TagId[]
  readonly onToggle: (group: CardTags['groups'][number], tagId: TagId, on: boolean) => void
  readonly onClose: () => void
}

export function TagsSheet({ name, groups, selectedOf, onToggle, onClose }: TagsSheetProps) {
  const [chosen, setChosen] = useState<TagCategoryId | null>(null)
  const group = groups.find((candidate) => candidate.category.id === chosen) ?? groups[0]
  const held = group === undefined ? [] : selectedOf(group)
  return (
    <StopDrawer title={[t('profile.tagsOf'), name].join(OF)} opensAt="full" onClose={onClose}>
      <div className="flex flex-col gap-lg">
        {groups.length < 2 || group === undefined ? null : (
          <CategorySwitch
            categories={groups.map((one) => one.category)}
            value={group.category.id}
            onChange={(category) => {
              setChosen(category.id)
            }}
          />
        )}
        {group === undefined ? (
          <p className="px-sm text-body text-text-muted">{t('tags.emptyTitle')}</p>
        ) : (
          <div role="group" aria-label={group.category.name} className="flex min-h-action flex-wrap content-start gap-sm px-xs">
            {group.choices.map(({ tag, archived }) =>
              archived && !held.includes(tag.id) ? null : (
                <TagChoice
                  key={tag.id}
                  tag={shownTag(tag, group.category)}
                  chosen={held.includes(tag.id)}
                  onChange={(on) => {
                    onToggle(group, tag.id, on)
                  }}
                />
              ),
            )}
          </div>
        )}
      </div>
      <DrawerAction onPress={onClose}>{t('profile.tagsReady')}</DrawerAction>
    </StopDrawer>
  )
}
