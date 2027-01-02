import { t, type I18nKey } from '@i18n'
import type { ComponentType, CSSProperties } from 'react'
import { ToggleButton, ToggleButtonGroup, type Key } from 'react-aria-components'

// A few states of one thing as icons in one small capsule (D-536), one always pressed: the lighter place under the chosen
// one slides to the next. For what an icon alone says; a choice that needs its words is a `Segmented`.

const ICON = 18
const STROKE = 2

/** An icon of the set, or a shape of the app's own that takes the color around it. */
export type SwitchIcon = ComponentType<{ readonly size: number; readonly strokeWidth: number; readonly 'aria-hidden': true }>

export interface IconSwitchOption<Id extends string> {
  readonly id: Id
  readonly labelKey: I18nKey
  readonly Icon: SwitchIcon
}

export interface IconSwitchProps<Id extends string> {
  readonly labelKey: I18nKey
  readonly options: readonly IconSwitchOption<Id>[]
  readonly value: Id
  readonly onChange: (value: Id) => void
  /** One under the other, where the room is narrow and tall (D-594). */
  readonly upright?: boolean
}

type Place = CSSProperties & Record<'--place', number>

export function IconSwitch<Id extends string>({ labelKey, options, value, onChange, upright = false }: IconSwitchProps<Id>) {
  const choose = (keys: Set<Key>) => {
    const chosen = options.find((option) => keys.has(option.id))
    if (chosen !== undefined) onChange(chosen.id)
  }
  const place: Place = { '--place': Math.max(0, options.findIndex((option) => option.id === value)) }
  return (
    <ToggleButtonGroup
      aria-label={t(labelKey)}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
      onSelectionChange={choose}
      data-side-drag="off"
      style={place}
      className={`${upright ? 'icon-switch-upright flex-col' : 'icon-switch w-fit'} relative flex shrink-0 rounded-full bg-inner p-2xs`}
    >
      <span aria-hidden className={`${upright ? 'icon-switch-place-upright' : 'icon-switch-place'} absolute rounded-full bg-tab-active shadow-rim`} />
      {options.map(({ id, labelKey: name, Icon }) => (
        <ToggleButton
          key={id}
          id={id}
          aria-label={t(name)}
          className={`${upright ? 'icon-switch-side-upright relative' : 'icon-switch-side press-room'} inline-flex cursor-pointer items-center justify-center rounded-full text-text-muted outline-focus data-focus-visible:outline-2 data-selected:text-action-solid`}
        >
          <Icon aria-hidden size={ICON} strokeWidth={STROKE} />
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  )
}
