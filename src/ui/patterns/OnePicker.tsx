import { t } from '@i18n'
import { Search } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Button as AriaButton, Input, SearchField } from 'react-aria-components'
import { StopDrawer } from '../kit/StopDrawer'

// One name chosen of a list (D-549, D-600): the names, and the search at the foot as in the list several are chosen from
// (D-544). A press on a name is the choice.

const ICON = 20
/** The most names in sight at once. */
const SHOWN = 8

type Rows = CSSProperties & Record<'--rows', number>

export interface OnePickerProps<Item> {
  readonly title: string
  readonly items: readonly Item[]
  readonly keyOf: (item: Item) => string
  readonly nameOf: (item: Item) => string
  readonly matches: (item: Item, query: string) => boolean
  /** A choice that is none of the names, first and quieter than they are; the search leaves it where it is. */
  readonly none?: { readonly label: string; readonly onPick: () => void }
  readonly onPick: (item: Item) => void
  readonly onClose: () => void
}

const ROW =
  'flex min-h-pick w-full cursor-pointer items-center rounded-control px-md text-start text-heading outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner'

export function OnePicker<Item>({ title, items, keyOf, nameOf, matches, none, onPick, onClose }: OnePickerProps<Item>) {
  const [query, setQuery] = useState('')
  const found = items.filter((item) => matches(item, query))
  const rows: Rows = { '--rows': Math.min(Math.max(items.length + (none === undefined ? 0 : 1), 1), SHOWN) }
  return (
    <StopDrawer title={title} opensAt="full" onClose={onClose}>
      <div className="flex flex-col gap-sm">
        <ul aria-label={title} className="pick-list flex flex-col overflow-y-auto overscroll-contain" style={rows}>
          {none === undefined ? null : (
            <li className="border-b border-divider">
              <AriaButton onPress={none.onPick} className={`${ROW} text-text-muted`}>
                {none.label}
              </AriaButton>
            </li>
          )}
          {found.map((item) => (
            <li key={keyOf(item)} className="border-b border-divider last:border-none">
              <AriaButton
                onPress={() => {
                  onPick(item)
                }}
                className={ROW}
              >
                <span className="min-w-none truncate">{nameOf(item)}</span>
              </AriaButton>
            </li>
          ))}
          {found.length > 0 ? null : <li className="px-md py-lg text-body text-text-muted">{t('request.nobody')}</li>}
        </ul>
        <SearchField aria-label={t('request.search')} value={query} onChange={setQuery} className="flex h-touch min-w-none items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2">
          <Search aria-hidden size={ICON} className="shrink-0 text-text-muted" />
          <Input name="search" autoComplete="off" enterKeyHint="search" placeholder={t('request.search')} className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
        </SearchField>
      </div>
    </StopDrawer>
  )
}
