import type { Soldier } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, matchesName } from '@logic'
import { Search } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Button as AriaButton, Input, SearchField } from 'react-aria-components'
import { StopDrawer } from '../kit/StopDrawer'

// One person chosen from the unit (D-549): the names, and the search at the foot as in the list several are chosen from (D-544).
// A press on a name is the choice.

const ICON = 20
/** The most names in sight at once. */
const SHOWN = 8

type Rows = CSSProperties & Record<'--rows', number>

export interface PersonPickerProps {
  readonly titleKey: I18nKey
  readonly people: readonly Soldier[]
  readonly onPick: (person: Soldier) => void
  readonly onClose: () => void
}

export function PersonPicker({ titleKey, people, onPick, onClose }: PersonPickerProps) {
  const [query, setQuery] = useState('')
  const found = people.filter((person) => matchesName(person, query))
  const rows: Rows = { '--rows': Math.min(Math.max(people.length, 1), SHOWN) }
  return (
    <StopDrawer title={t(titleKey)} opensAt="full" onClose={onClose}>
      <div className="flex flex-col gap-sm">
        <ul aria-label={t(titleKey)} className="pick-list flex flex-col overflow-y-auto overscroll-contain" style={rows}>
          {found.map((person) => (
            <li key={person.id} className="border-b border-divider last:border-none">
              <AriaButton
                onPress={() => {
                  onPick(person)
                }}
                className="flex min-h-pick w-full cursor-pointer items-center rounded-control px-md text-start text-heading outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner"
              >
                <span className="min-w-none truncate">{fullName(person)}</span>
              </AriaButton>
            </li>
          ))}
          {found.length > 0 ? null : <li className="px-md py-lg text-body text-text-muted">{t('request.nobody')}</li>}
        </ul>
        <SearchField aria-label={t('request.search')} value={query} onChange={setQuery} className="flex h-touch min-w-none items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2">
          <Search aria-hidden size={ICON} className="shrink-0 text-text-muted" />
          <Input name="search" autoComplete="off" enterKeyHint="search" placeholder={t('request.search')} className="plain-search h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
        </SearchField>
      </div>
    </StopDrawer>
  )
}
