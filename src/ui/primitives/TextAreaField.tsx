import { t, type I18nKey } from '@i18n'
import { Label, Text, TextArea, TextField as AriaTextField } from 'react-aria-components'
import { FIELD, FIELD_AREA, FIELD_ERROR, FIELD_LABEL } from './fieldLook'

// A few lines of free text (a comment, a note). Like every field it shows its label, its value and one error.

export interface TextAreaFieldProps {
  readonly labelKey: I18nKey
  readonly name: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly error: I18nKey | null
  /** Opened by a press to be written in at once. */
  readonly autoFocus?: boolean
}

export function TextAreaField({ labelKey, name, value, onChange, error, autoFocus = false }: TextAreaFieldProps) {
  return (
    <AriaTextField
      name={name}
      value={value}
      onChange={onChange}
      isInvalid={error !== null}
      autoFocus={autoFocus}
      validationBehavior="aria"
      className={FIELD}
    >
      <Label className={FIELD_LABEL}>{t(labelKey)}</Label>
      <TextArea
        rows={3}
        className={FIELD_AREA}
      />
      {error === null ? null : (
        <Text slot="errorMessage" className={FIELD_ERROR}>
          {t(error)}
        </Text>
      )}
    </AriaTextField>
  )
}
