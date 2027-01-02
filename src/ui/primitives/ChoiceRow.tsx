import { t, type I18nKey } from '@i18n'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { Button as AriaButton, Label, Radio, RadioGroup, Text } from 'react-aria-components'
import { FIELD, FIELD_BOX, FIELD_ERROR, FIELD_LABEL } from './fieldLook'
import { fieldLabel, type FieldLabel } from './label'
import type { SelectOption } from './SelectField'

// Pick one of a short list that opens in its own place (D-547): the row says what is chosen, and a press lets the list down under
// it, inside the same capsule. Nothing opens over the page. A longer list, or one in a narrow place, is a `SelectField`.

const ICON = 18

export interface ChoiceRowProps<T> {
  readonly labelKey: FieldLabel
  readonly name: string
  readonly value: T
  readonly options: readonly SelectOption<T>[]
  readonly onChange: (value: T) => void
  readonly error: I18nKey | null
}

function textOf<T>(option: SelectOption<T>): string {
  return 'text' in option.label ? option.label.text : t(option.label.key)
}

export function ChoiceRow<T>({ labelKey, name, value, options, onChange, error }: ChoiceRowProps<T>) {
  const [open, setOpen] = useState(false)
  const list = useId()
  const label = useId()
  const chosen = options.find((option) => option.value === value)
  return (
    <div className={FIELD}>
      <span id={label} className={FIELD_LABEL}>
        {fieldLabel(labelKey)}
      </span>
      <div className={open ? 'rounded-notices bg-inner' : ''}>
        <AriaButton
          aria-labelledby={`${label} ${list}-value`}
          aria-expanded={open}
          onPress={() => {
            setOpen(!open)
          }}
          className={`flex cursor-pointer items-center justify-between gap-sm px-lg ${FIELD_BOX} data-focus-visible:outline-2`}
        >
          <span id={`${list}-value`} className="truncate">
            {chosen === undefined ? '' : textOf(chosen)}
          </span>
          <ChevronDown aria-hidden size={ICON} className={`shrink-0 text-text-muted transition-transform duration-ui ease-standard motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </AriaButton>
        {open ? (
          <RadioGroup
            aria-labelledby={label}
            name={name}
            value={chosen?.key ?? null}
            onChange={(key) => {
              const next = options.find((option) => option.key === key)
              if (next !== undefined) onChange(next.value)
              setOpen(false)
            }}
            className="flex flex-col pb-sm"
          >
            {options.map((option) => (
              <Radio
                key={option.key}
                value={option.key}
                className="group flex min-h-touch cursor-pointer items-center justify-between gap-sm rounded-full px-lg text-input outline-focus data-focus-visible:outline-2 data-selected:font-semibold"
              >
                <Label className="truncate">{textOf(option)}</Label>
                <Check aria-hidden size={ICON} className="invisible shrink-0 text-action-solid group-data-selected:visible" />
              </Radio>
            ))}
          </RadioGroup>
        ) : null}
      </div>
      {error === null ? null : (
        <Text slot="errorMessage" className={FIELD_ERROR}>
          {t(error)}
        </Text>
      )}
    </div>
  )
}
