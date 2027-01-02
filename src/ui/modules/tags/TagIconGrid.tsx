import type { TagIconKey, TagLook } from '@config'
import { t } from '@i18n'
import { ToggleButton } from 'react-aria-components'
import { TagIcon } from '../../kit/TagChip'
import { TAG_GLYPHS } from '../../theme/tagIcons'

// The icons a tag may take (D-546), all in sight and each pressed: the one chosen stands on the tag's own ground, and a second
// press leaves the tag without one.

const SIZE = 22
const CHOSEN: Readonly<Record<TagLook, string>> = {
  steel: 'data-selected:bg-tag-steel data-selected:text-on-tag-steel',
  sand: 'data-selected:bg-tag-sand data-selected:text-on-tag-sand',
}

export interface TagIconGridProps {
  readonly icons: readonly TagIconKey[]
  readonly look: TagLook
  readonly value: string | null
  readonly onPress: (icon: TagIconKey) => void
}

export function TagIconGrid({ icons, look, value, onPress }: TagIconGridProps) {
  if (icons.length === 0) return null
  return (
    <div role="group" aria-label={t('icons.label')} className="grid grid-cols-5 justify-items-center">
      {icons.map((icon) => (
        <ToggleButton
          key={icon}
          aria-label={t(TAG_GLYPHS[icon].labelKey)}
          isSelected={value === icon}
          onChange={() => {
            onPress(icon)
          }}
          className={`inline-flex size-touch cursor-pointer items-center justify-center rounded-full text-text-muted outline-focus data-focus-visible:outline-2 ${CHOSEN[look]}`}
        >
          <TagIcon icon={icon} size={SIZE} />
        </ToggleButton>
      ))}
    </div>
  )
}
