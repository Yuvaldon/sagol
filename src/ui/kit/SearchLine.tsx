import { SHELL } from '@config'
import { t } from '@i18n'
import { Search, X } from 'lucide-react'
import { useRef } from 'react'
import { Button as AriaButton, Input, SearchField } from 'react-aria-components'

// The one field that searches a list (D-541, D-593): what it searches is written in it, a glass at its end, and once there are words a cross that
// takes them out, as Escape does. Its ground and its size are the place's.

const ICON = 22

export interface SearchLineProps {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  /** A field that a press opened takes the keyboard as it shows. */
  readonly autoFocus?: boolean
  /** Its ground: on a page a filled capsule of a control's height, unless the place has its own. */
  readonly className?: string
}

export function SearchLine({ label, value, onChange, autoFocus = false, className = 'h-tab w-full bg-inner' }: SearchLineProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <SearchField
      aria-label={label}
      value={value}
      onChange={onChange}
      autoFocus={autoFocus}
      onSubmit={() => {
        input.current?.blur()
      }}
      className={`${className} flex items-center overflow-hidden rounded-full outline-focus outline-offset-2 has-data-focus-visible:outline-2`}
    >
      <Input
        ref={input}
        name="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={label}
        className="h-full w-full min-w-none flex-1 bg-transparent ps-xl text-input text-text outline-none placeholder:text-text-muted"
      />
      {value === '' ? (
        <span aria-hidden className="pointer-events-none shrink-0 pe-lg text-action-solid">
          <Search size={ICON} strokeWidth={SHELL.tabStroke.action} />
        </span>
      ) : (
        <AriaButton
          aria-label={t('screens.clearSearch')}
          className="inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-focus -outline-offset-2 data-focus-visible:outline-2"
        >
          <X aria-hidden size={ICON} strokeWidth={SHELL.tabStroke.action} />
        </AriaButton>
      )}
    </SearchField>
  )
}
