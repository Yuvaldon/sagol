import type { TagLook } from '@config'
import { t } from '@i18n'
import type { ShownTag } from '@logic'
import { X } from 'lucide-react'
import { Button as AriaButton, ToggleButton } from 'react-aria-components'
import { tagGlyphOf } from '../theme/tagIcons'

// A tag, wherever one is shown (D-546): a capsule in one of two quiet tones, by its category, with its icon if it has one. In an
// edit it has a cross, and where tags are chosen it is an outline until it is held.

const SHAPE = 'inline-flex h-chip max-w-full min-w-none shrink-0 items-center gap-snug rounded-full text-small font-semibold'
const TONES: Readonly<Record<TagLook, string>> = { steel: 'bg-tag-steel text-on-tag-steel', sand: 'bg-tag-sand text-on-tag-sand' }
const CHOSEN: Readonly<Record<TagLook, string>> = {
  steel: 'data-selected:border-transparent data-selected:bg-tag-steel data-selected:text-on-tag-steel',
  sand: 'data-selected:border-transparent data-selected:bg-tag-sand data-selected:text-on-tag-sand',
}
const ICON = 16
const LONG = 1.3
const STROKE = 2
const LONG_STROKE = 1.65
const CROSS = 14
const WORD = ' '

/** A tag's icon at a size; nothing for a tag without one. */
export function TagIcon({ icon, size = ICON }: { readonly icon: string | null; readonly size?: number }) {
  const glyph = tagGlyphOf(icon)
  if (glyph === null) return null
  const long = glyph.long === true
  return <glyph.Icon aria-hidden size={long ? Math.round(size * LONG) : size} strokeWidth={long ? LONG_STROKE : STROKE} className="shrink-0" />
}

function Content({ tag }: { readonly tag: ShownTag }) {
  return (
    <>
      <TagIcon icon={tag.icon} />
      <span className="truncate">{tag.name}</span>
    </>
  )
}

export function TagChip({ tag, onRemove }: { readonly tag: ShownTag; readonly onRemove?: () => void }) {
  if (onRemove === undefined) {
    return (
      <span className={`${SHAPE} px-cozy ${TONES[tag.look]}`}>
        <Content tag={tag} />
      </span>
    )
  }
  return (
    <span className={`${SHAPE} ps-cozy ${TONES[tag.look]}`}>
      <Content tag={tag} />
      {/* Each cross names its tag: a list of "הסרת התגית" alone says nothing to a reader (D-490). */}
      <AriaButton
        aria-label={[t('profile.tagRemove'), tag.name].join(WORD)}
        onPress={onRemove}
        className="press-room -ms-xs inline-flex h-full w-xl shrink-0 cursor-pointer items-center justify-center rounded-full outline-focus data-focus-visible:outline-2"
      >
        <X aria-hidden size={CROSS} strokeWidth={STROKE} />
      </AriaButton>
    </span>
  )
}

export function TagChoice({ tag, chosen, onChange }: { readonly tag: ShownTag; readonly chosen: boolean; readonly onChange: (chosen: boolean) => void }) {
  return (
    <ToggleButton
      isSelected={chosen}
      onChange={onChange}
      className={`${SHAPE} press-room cursor-pointer border border-line px-cozy text-text-muted outline-focus outline-offset-2 data-focus-visible:outline-2 ${CHOSEN[tag.look]}`}
    >
      <Content tag={tag} />
    </ToggleButton>
  )
}
