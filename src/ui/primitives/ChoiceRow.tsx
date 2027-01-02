import { t, type I18nKey } from '@i18n'
import { matchesWords } from '@logic'
import { Check, ChevronDown, Search } from 'lucide-react'
import { useId, useState } from 'react'
import { Button as AriaButton, Input, Label, Radio, RadioGroup, SearchField, Text } from 'react-aria-components'
import { FIELD, FIELD_BOX, FIELD_ERROR, FIELD_LABEL } from './fieldLook'
import { fieldLabel, type FieldLabel } from './label'
import type { SelectOption } from './SelectField'

// Pick one of a short list that opens in its own place (D-547): the row says what is chosen, and a press lets the list down under
// it, inside the same capsule. Nothing opens over the page. A long list of names has a search at its head; one in a narrow
// place is a `SelectField`.

const ICON = 18
/** As many as are read at a glance: more are searched. */
const FEW = 8
const WORD = ' '

export interface ChoiceRowProps<T> {
  readonly labelKey: FieldLabel
  readonly name: string
  readonly value: T
  readonly options: readonly SelectOption<T>[]
  readonly onChange: (value: T) => void
  readonly error: I18nKey | null
  /** What the list is searched for, where it may be long. */
  readonly searchKey?: I18nKey
  /** Its name stands inside the capsule, across from what is chosen, as in a card's other lines (D-593). */
  readonly inside?: boolean
}

function textOf<T>(option: SelectOption<T>): string {
  return 'text' in option.label ? option.label.text : t(option.label.key)
}

export function ChoiceRow<T>({ labelKey, name, value, options, onChange, error, searchKey, inside = false }: ChoiceRowProps<T>) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searches = searchKey !== undefined && options.length > FEW
  const shown = searches ? options.filter((option) => matchesWords(textOf(option), query)) : options
  const list = useId()
  const label = useId()
  const chosen = options.find((option) => option.value === value)
  return (
    <div className={FIELD}>
      {inside ? null : (
        <span id={label} className={FIELD_LABEL}>
          {fieldLabel(labelKey)}
        </span>
      )}
      <div className={open ? 'rounded-notices bg-inner' : ''}>
        <AriaButton
          aria-labelledby={`${label} ${list}-value`}
          aria-expanded={open}
          onPress={() => {
            setOpen(!open)
            setQuery('')
          }}
          className={`flex cursor-pointer items-center justify-between gap-sm px-lg ${FIELD_BOX} data-focus-visible:outline-2`}
        >
          {inside ? (
            <span id={label} className="shrink-0 text-body text-text-muted">
              {fieldLabel(labelKey)}
            </span>
          ) : null}
          {/* As it is heard: the name and what is chosen don't run into each other. */}
          {inside ? WORD : null}
          <span id={`${list}-value`} className={`truncate ${inside ? 'flex-1 text-end text-input font-bold' : ''}`}>
            {chosen === undefined ? '' : textOf(chosen)}
          </span>
          <ChevronDown aria-hidden size={ICON} className={`shrink-0 text-text-muted transition-transform duration-ui ease-standard motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </AriaButton>
        {open && searches ? (
          <SearchField
            aria-label={t(searchKey)}
            value={query}
            onChange={setQuery}
            className="mx-sm mb-xs flex h-touch items-center gap-sm rounded-full bg-surface px-lg outline-focus has-data-focus-visible:outline-2"
          >
            <Search aria-hidden size={ICON} className="shrink-0 text-text-muted" />
            <Input name={`${name}-search`} autoComplete="off" enterKeyHint="search" placeholder={t(searchKey)} className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
          </SearchField>
        ) : null}
        {open ? (
          <RadioGroup
            aria-labelledby={label}
            name={name}
            value={chosen?.key ?? null}
            onChange={(key) => {
              const next = options.find((option) => option.key === key)
              if (next !== undefined) onChange(next.value)
            }}
            className="flex flex-col pb-sm"
          >
            {shown.map((option) => (
              <Radio
                key={option.key}
                value={option.key}
                // A press settles it, also on the one that is chosen; the arrows pass from one to the next.
                onPress={() => {
                  setOpen(false)
                }}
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
