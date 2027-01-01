import { ARCHIVE_ENTITY, PANEL_IDS, type PeopleListId } from '@config'
import type { SoldierId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import {
  archivedRows,
  usePanel,
  usePeopleList,
  usePeopleLists,
  usePeopleView,
  useRosterPermissions,
  useShellPlace,
  useSoldiersWithArchived,
  useToday,
  useUnits,
  type PeopleView,
} from '@logic'
import { Archive, Search, SlidersHorizontal, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import { headingLabel } from '../../board/labels'
import { OptionsMenu, type OptionAction } from '../../kit/OptionsMenu'
import { ReportOfDay } from '../../board/day/ReportOfDay'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { TextField } from '../../primitives/fields'
import { CapsuleButton } from '../manage/CapsuleButton'
import { PageFrame, PageHeading } from '../PageFrame'
import { PersonRow } from './PersonRow'
import { usePeopleOptions } from './usePeopleOptions'
import { WaitingList } from './WaitingList'

// The people (D-536), for who commands: everyone by name, or what waits for an answer, two titles of one page. What waits comes first and is
// where it opens (D-540). Above both the same search. The people are ordered, grouped and filtered as a board is, and their order by who is present is today's report.

const ICON = 21
const ROW_ICON = 18
const NONE: readonly never[] = []

const TITLES = { requests: 'screens.requests', people: 'screens.people' } as const satisfies Readonly<Record<PeopleListId, I18nKey>>

function useFooter(): readonly OptionAction[] {
  const place = useShellPlace()
  const panel = usePanel()
  const units = useUnits()
  const withArchived = useSoldiersWithArchived()
  const archived = useMemo(() => (withArchived.status === 'ready' ? archivedRows(withArchived.value) : NONE), [withArchived])
  const roster = useRosterPermissions(archived, units.status === 'ready' ? units.value : NONE)
  const back = archived.filter((soldier) => roster.archive(soldier)).length
  return [
    ...(roster.create
      ? [
          {
            key: 'add',
            label: t('manage.pages.addSoldiers'),
            icon: <UserPlus aria-hidden size={ROW_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              place.openPage('add_soldiers')
            },
          },
        ]
      : []),
    ...(back === 0
      ? []
      : [
          {
            key: 'archive',
            label: [t('manage.people.archive'), String(back)].join(' · '),
            icon: <Archive aria-hidden size={ROW_ICON} className="shrink-0 text-text-muted" />,
            onPress: () => {
              panel.open(PANEL_IDS.soldiers, { entity: ARCHIVE_ENTITY })
            },
          },
        ]),
  ]
}

/** Everyone, or the report in their place. */
function People({ view, query }: { readonly view: PeopleView; readonly query: string }) {
  const today = useToday()
  const list = usePeopleList(view, query)
  const [open, setOpen] = useState<SoldierId | null>(null)
  if (view.report) return today === null ? <LoadingNotice /> : <ReportOfDay day={today} />
  if (list.status === 'failed') return <FailureNotice error={list.error} />
  if (list.status === 'loading') return <LoadingNotice />
  if (list.value.count === 0) {
    return (
      <p role="status" className="px-sm py-lg text-body text-text-muted">
        {t(query === '' ? 'manage.people.emptyTitle' : 'manage.people.noResults')}
      </p>
    )
  }
  return (
    <ul aria-label={t('manage.people.listLabel')} className="flex flex-col">
      {list.value.items.map((item) =>
        item.kind === 'group' ? (
          <li key={item.key} className="flex items-baseline gap-xs px-sm pt-lg pb-2xs text-small font-bold text-text-muted">
            <h2 className="min-w-none truncate">{headingLabel(item.label)}</h2>
            <span className="tabular-nums">{item.size}</span>
          </li>
        ) : (
          <PersonRow
            key={item.key}
            row={item}
            open={open === item.soldier.id}
            onToggle={() => {
              setOpen(open === item.soldier.id ? null : item.soldier.id)
            }}
          />
        ),
      )}
    </ul>
  )
}

const TITLE =
  'flex cursor-pointer items-center gap-xs rounded-control py-xs text-title font-bold tracking-tight text-text-faint outline-focus outline-offset-2 data-focus-visible:outline-2 data-selected:text-text'

export function PeopleScreen() {
  const { lists, shown, waiting, show } = usePeopleLists()
  const state = usePeopleView()
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  // The next days are the calendar's to show: a name and what one holds is all a row says.
  const { sort, group, inactive, tag, report } = state
  const view = useMemo((): PeopleView => ({ sort, group, inactive, tag, report, days: false }), [sort, group, inactive, tag, report])
  const list = usePeopleList(view, '')
  const rows = usePeopleOptions(state, list.status === 'ready' ? list.value : null)
  const footer = useFooter()
  return (
    <PageFrame wide high>
      <PageHeading className="sr-only">{t(TITLES[shown])}</PageHeading>
      <Tabs
        selectedKey={shown}
        onSelectionChange={(key) => {
          const list = lists.find((candidate) => candidate === key)
          if (list !== undefined) show(list)
        }}
        className="contents"
      >
        <header className="flex min-h-tab items-center justify-between gap-sm">
          <TabList aria-label={t('screens.lists')} className="flex items-center gap-lg px-sm">
            {lists.map((list) => (
              <Tab key={list} id={list} className={TITLE}>
                {t(TITLES[list])}
                {list === 'people' || waiting === 0 ? null : (
                  <span className="inline-flex h-xl min-w-xl items-center justify-center rounded-full bg-action-solid px-snug text-small font-bold tracking-normal text-on-action tabular-nums">{waiting}</span>
                )}
              </Tab>
            ))}
          </TabList>
          <div className="flex shrink-0 items-center">
            {shown === 'people' && view.report ? null : (
              <CapsuleButton
                labelKey="manage.people.search"
                pressed={searching}
                onPress={() => {
                  if (searching) setQuery('')
                  setSearching(!searching)
                }}
              >
                <Search aria-hidden size={ICON} />
              </CapsuleButton>
            )}
            {shown === 'people' ? <OptionsMenu labelKey="manage.people.options" icon={<SlidersHorizontal aria-hidden size={ICON} />} rows={rows} footer={footer} /> : null}
          </div>
        </header>
        <TabPanel key={shown} id={shown} className="flex flex-col gap-lg outline-focus outline-offset-2 data-focus-visible:outline-2">
          {searching && !(shown === 'people' && view.report) ? (
            // The field takes the keyboard as it opens: the search is what the press asked for.
            <TextField labelKey="manage.people.searchLabel" name="search" value={query} onChange={setQuery} error={null} autoFocus />
          ) : null}
          {shown === 'requests' ? <WaitingList query={query} /> : <People view={view} query={view.report ? '' : query} />}
        </TabPanel>
      </Tabs>
    </PageFrame>
  )
}
