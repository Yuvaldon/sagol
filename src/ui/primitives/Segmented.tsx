import { t, type I18nKey } from '@i18n'
import type { ReactNode } from 'react'
import { ToggleButton, ToggleButtonGroup, type Key } from 'react-aria-components'
import { fieldLabel, type FieldLabel } from './label'

// One of a few things in words (D-318): pills in a low track, one always pressed, as high as every switch of the system (D-546).
// Arrow keys move between them.

export interface SegmentedOption<Id extends string> {
  readonly id: Id
  readonly label: FieldLabel
  readonly icon?: ReactNode
  readonly isDisabled?: boolean
}

export interface SegmentedProps<Id extends string> {
  readonly labelKey: I18nKey
  readonly options: readonly SegmentedOption<Id>[]
  readonly value: Id
  readonly onChange: (value: Id) => void
  /** As wide as what holds it, the same room for each. */
  readonly wide?: boolean
}

export function Segmented<Id extends string>({ labelKey, options, value, onChange, wide = false }: SegmentedProps<Id>) {
  const choose = (keys: Set<Key>) => {
    const chosen = options.find((option) => keys.has(option.id))
    if (chosen !== undefined) onChange(chosen.id)
  }
  return (
    <ToggleButtonGroup
      aria-label={t(labelKey)}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={choose}
      className={`h-switch shrink-0 gap-2xs rounded-full bg-inner p-2xs ${wide ? 'grid auto-cols-fr grid-flow-col' : 'flex w-fit'}`}
    >
      {options.map((option) => (
        <ToggleButton
          key={option.id}
          id={option.id}
          isDisabled={option.isDisabled ?? false}
          className="press-room flex h-full min-w-none cursor-pointer items-center justify-center gap-xs rounded-full px-md text-control font-semibold text-text-muted outline-focus data-disabled:text-text-faint data-focus-visible:outline-2 data-selected:bg-tab-active data-selected:text-text"
        >
          {option.icon}
          <span className="truncate">{fieldLabel(option.label)}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
