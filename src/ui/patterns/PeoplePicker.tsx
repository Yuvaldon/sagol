import type { CommandRank, CommandRankId, Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, matchesName } from '@logic'
import { Check, Search } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Button as AriaButton, Checkbox, CheckboxGroup, Heading, Input, SearchField, ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import { countText } from './people'

// The one list people are chosen from (D-544), in the place of what asked for them and never over it: a tick before each
// name, everyone at once from a button of its own, and the search at its foot beside the round button that confirms.

const TICK = 15
const ICON = 20
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'

/** The most names in sight at once. */
const SHOWN = 8
const NO_RANKS: readonly never[] = []

type Rows = CSSProperties & Record<'--rows', number>

export interface PeoplePickerProps {
  /** What is asked, while nobody is chosen. */
  readonly ask: string
  /** Whom it offers, by name. */
  readonly people: readonly Soldier[]
  readonly chosen: readonly SoldierId[]
  readonly onChange: (chosen: readonly SoldierId[]) => void
  readonly onDone: () => void
  /** Where people are chosen by what they do (D-611): each one's rank beside the name, and a line that leaves one rank in sight. */
  readonly ranks?: readonly CommandRank[]
}

export function PeoplePicker({ ask, people, chosen, onChange, onDone, ranks = NO_RANKS }: PeoplePickerProps) {
  const [query, setQuery] = useState('')
  const [rank, setRank] = useState<CommandRankId | null>(null)
  const found = people.filter((person) => (rank === null || person.command_rank_id === rank) && matchesName(person, query))
  // Only the ranks of who is offered, the senior first.
  const offered = ranks.filter((one) => people.some((person) => person.command_rank_id === one.id)).toSorted((a, b) => b.seniority - a.seniority)
  const rankOf = (person: Soldier) => offered.find((one) => one.id === person.command_rank_id)
  const rows: Rows = { '--rows': Math.min(Math.max(people.length, 1), SHOWN) }
  // Everyone the list shows: what a search left out is not pressed with them.
  const all = found.length > 0 && found.every((person) => chosen.includes(person.id))
  return (
    <div className="flex min-h-none flex-col gap-sm">
      <div className="flex min-h-touch items-center justify-between ps-md">
        <Heading slot="title" level={2} className="text-body font-bold" aria-live="polite">
          {chosen.length === 0 ? ask : countText(chosen.length)}
        </Heading>
        <AriaButton
          onPress={() => {
            const shown = new Set(found.map((person) => person.id))
            onChange(all ? chosen.filter((id) => !shown.has(id)) : [...chosen, ...[...shown].filter((id) => !chosen.includes(id))])
          }}
          className={`inline-flex min-h-touch cursor-pointer items-center rounded-full px-md text-body font-bold text-action-solid ${FOCUS}`}
        >
          {t(all ? 'request.clear' : 'request.everyone')}
        </AriaButton>
      </div>
      {offered.length < 2 ? null : (
        <ToggleButtonGroup
          aria-label={t('access.give.ranks')}
          selectionMode="single"
          selectedKeys={rank === null ? [] : [rank]}
          onSelectionChange={(keys) => {
            setRank(offered.find((one) => keys.has(one.id))?.id ?? null)
          }}
          className="no-bar -mx-md flex shrink-0 gap-xs overflow-x-auto px-md py-2xs"
        >
          {offered.map((one) => (
            <ToggleButton
              key={one.id}
              id={one.id}
              className="inline-flex h-bar shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-selected:bg-action-solid data-selected:text-on-action"
            >
              {one.short_title ?? one.title}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      )}
      <CheckboxGroup
        aria-label={ask}
        value={[...chosen]}
        onChange={(ids) => {
          // In the order they were pressed: the one chosen first is the one named first.
          const added = people.filter((person) => ids.includes(person.id) && !chosen.includes(person.id)).map((person) => person.id)
          onChange([...chosen.filter((id) => ids.includes(id)), ...added])
        }}
        className="pick-list flex flex-col overflow-y-auto overscroll-contain px-md"
        style={rows}
      >
        {found.map((person) => (
          <Checkbox
            key={person.id}
            value={person.id}
            className="group flex min-h-pick shrink-0 cursor-pointer items-center gap-md border-b border-divider text-heading text-text outline-focus -outline-offset-2 last:border-none data-focus-visible:outline-2 data-selected:font-bold"
          >
            <span aria-hidden className="flex size-tick shrink-0 items-center justify-center rounded-full border border-line text-on-action group-data-selected:border-action-solid group-data-selected:bg-action-solid">
              <Check size={TICK} strokeWidth={3} className="invisible group-data-selected:visible" />
            </span>
            <span className="flex min-w-none items-baseline gap-sm">
              <span className="min-w-none truncate">{fullName(person)}</span>
              {rankOf(person) === undefined ? null : <span className="shrink-0 text-small font-normal text-text-muted">{rankOf(person)?.short_title ?? rankOf(person)?.title}</span>}
            </span>
          </Checkbox>
        ))}
        {found.length > 0 ? null : <p className="py-lg text-body text-text-muted">{t('request.nobody')}</p>}
      </CheckboxGroup>
      <div className="flex items-center gap-sm">
        <SearchField aria-label={t('request.search')} value={query} onChange={setQuery} className="flex h-touch min-w-none flex-1 items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2">
          <Search aria-hidden size={ICON} className="shrink-0 text-text-muted" />
          <Input name="search" autoComplete="off" enterKeyHint="search" placeholder={t('request.search')} className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted" />
        </SearchField>
        <AriaButton aria-label={t('request.chosen')} onPress={onDone} className={`inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action ${FOCUS}`}>
          <Check aria-hidden size={ICON} strokeWidth={2.6} />
        </AriaButton>
      </div>
    </div>
  )
}
