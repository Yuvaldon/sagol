import { Switch } from 'react-aria-components'
import { fieldLabel, type FieldLabel } from './label'

// An on and off choice. The thumb moves and the track fills, so the state is not carried by color alone.

/** The track and its thumb, inside a `Switch` of the class `group`: a phone's own size (D-544). */
export function SwitchTrack() {
  return (
    <span data-press-shape="" className="switch-track flex shrink-0 items-center rounded-full bg-line outline-focus outline-offset-2 group-data-focus-visible:outline-2 group-data-selected:bg-action-solid">
      <span className="switch-thumb rounded-full bg-surface shadow-rim" />
    </span>
  )
}

export interface SwitchFieldProps {
  readonly labelKey: FieldLabel
  readonly name: string
  readonly value: boolean
  readonly onChange: (value: boolean) => void
  /** The choice cannot be made now. */
  readonly isDisabled?: boolean
}

export function SwitchField({ labelKey, name, value, onChange, isDisabled = false }: SwitchFieldProps) {
  return (
    <Switch
      name={name}
      isSelected={value}
      onChange={onChange}
      isDisabled={isDisabled}
      className="group flex min-h-touch cursor-pointer items-center gap-sm text-control font-semibold text-text outline-none md:min-h-control data-disabled:cursor-default"
    >
      <SwitchTrack />
      <span className="group-data-disabled:text-text-muted">{fieldLabel(labelKey)}</span>
    </Switch>
  )
}
