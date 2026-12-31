import { ARCHIVE_ENTITY, PANEL_IDS, TWO_SCREENS } from '@config'
import type { SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  archivedRows,
  usePanel,
  usePeopleList,
  usePeopleView,
  useRosterPermissions,
  useShellPlace,
  useSoldiersWithArchived,
  useToday,
  useUnits,
  useWaiting,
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

// The people (D-536), for who commands: everyone by name, or what waits for an answer, two titles of one page. Above both the
// same search. The people are ordered, grouped and filtered as a board is, and their order by who is present is today's report.

const ICON = 21
const ROW_ICON = 18
const NONE: readonly never[] = []

type ListId = 'people' | 'requests'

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
  const place = useShellPlace()
  const waiting = useWaiting()
  const state = usePeopleView()
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const shown: ListId = place.page === TWO_SCREENS.list ? 'requests' : 'people'
  // The next days are the calendar's to show: a name and what one holds is all a row says.
  const { sort, group, inactive, tag, report } = state
  const view = useMemo((): PeopleView => ({ sort, group, inactive, tag, report, days: false }), [sort, group, inactive, tag, report])
  const list = usePeopleList(view, '')
  const rows = usePeopleOptions(state, list.status === 'ready' ? list.value : null)
  const footer = useFooter()
  const answers = waiting.answers || waiting.admits
  return (
    <PageFrame wide high>
      <PageHeading className="sr-only">{t(shown === 'requests' ? 'screens.requests' : 'screens.people')}</PageHeading>
      <Tabs
        selectedKey={shown}
        onSelectionChange={(key) => {
          if (key === 'requests') place.openPage(TWO_SCREENS.list)
          else place.openTab('manage')
        }}
        className="contents"
      >
        <header className="flex min-h-tab items-center justify-between gap-sm">
          <TabList aria-label={t('screens.lists')} className="flex items-center gap-lg px-sm">
            <Tab id="people" className={TITLE}>
              {t('screens.people')}
            </Tab>
            {answers ? (
              <Tab id="requests" className={TITLE}>
                {t('screens.requests')}
                {waiting.count === 0 ? null : (
                  <span className="inline-flex h-xl min-w-xl items-center justify-center rounded-full bg-action-solid px-snug text-small font-bold tracking-normal text-on-action tabular-nums">{waiting.count}</span>
                )}
              </Tab>
            ) : null}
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
