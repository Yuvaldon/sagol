import { SHELL, type PeopleListId } from '@config'
import { t, type I18nKey } from '@i18n'
import { usePeopleLists } from '@logic'
import { Search, X } from 'lucide-react'
import { useRef } from 'react'
import { Button as AriaButton, Input, SearchField } from 'react-aria-components'
import { useShellChrome } from '../chrome'

// The capsule of the lists (D-541): the field that searches the one in sight, in the very place and size of the capsule that
// adds over the calendar. The words stay as the title changes, and a press on the cross, or Escape, takes them out.

const LABELS = { requests: 'screens.searchRequests', people: 'screens.searchPeople' } as const satisfies Readonly<Record<PeopleListId, I18nKey>>
const ICON = 22

export function SearchCapsule({ className }: { readonly className: string }) {
  const { query, seek, searched, toTop } = useShellChrome()
  const { shown } = usePeopleLists()
  const input = useRef<HTMLInputElement>(null)
  if (!searched) return null
  const label = t(LABELS[shown])
  return (
    <SearchField
      aria-label={label}
      value={query}
      onChange={(next) => {
        seek(next)
        // What is found stands at the top of the list.
        toTop()
      }}
      onSubmit={() => {
        input.current?.blur()
      }}
      className={`${className} glass-bar pointer-events-auto flex items-center overflow-hidden rounded-full outline-focus outline-offset-2 has-data-focus-visible:outline-2`}
    >
      <Input
        ref={input}
        name="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={label}
        className="plain-search h-full w-full min-w-none flex-1 bg-transparent ps-xl text-input text-text outline-none placeholder:text-text-muted"
      />
      {query === '' ? (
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
