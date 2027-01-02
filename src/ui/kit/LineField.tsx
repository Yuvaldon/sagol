import { t, type I18nKey } from '@i18n'
import { Input, Label, Text, TextField } from 'react-aria-components'
import { FIELD_BOX, FIELD_ERROR } from '../primitives/fieldLook'
import { fieldLabel, type FieldLabel } from '../primitives/label'

// A short thing one writes in a card that is being edited (D-593): one line, its name at the start of the capsule and what is written across from it, as the card
// shows it when nobody writes. What stands for a title has its name as the words it waits with.

export interface LineFieldProps {
  readonly labelKey: FieldLabel
  readonly name: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly error: I18nKey | null
  readonly inputMode?: 'numeric' | 'tel'
  /** Numbers and technical values read left to right inside the RTL layout. */
  readonly dir?: 'ltr'
  /** It stands for the title of the card. */
  readonly title?: boolean
}

export function LineField({ labelKey, name, value, onChange, error, inputMode, dir, title = false }: LineFieldProps) {
  const label = fieldLabel(labelKey)
  return (
    <TextField name={name} value={value} onChange={onChange} isInvalid={error !== null} validationBehavior="aria" {...(title ? { 'aria-label': label } : {})} className="flex min-w-none flex-col gap-xs">
      <div className={`${FIELD_BOX} flex items-center gap-md px-lg has-data-focused:outline-2 has-data-invalid:outline-2 has-data-invalid:outline-status-rejected`}>
        {title ? null : <Label className="shrink-0 text-body text-text-muted">{label}</Label>}
        <Input
          {...(inputMode === undefined ? {} : { inputMode })}
          {...(dir === undefined ? {} : { dir })}
          {...(title ? { placeholder: label } : {})}
          className={`min-h-tab w-full min-w-none flex-1 bg-transparent outline-none placeholder:text-text-muted ${title ? 'text-heading font-bold' : 'text-input font-bold tabular-nums'} ${dir === undefined && !title ? 'text-end' : ''}`}
        />
      </div>
      {error === null ? null : (
        <Text slot="errorMessage" className={FIELD_ERROR}>
          {t(error)}
        </Text>
      )}
    </TextField>
  )
}
