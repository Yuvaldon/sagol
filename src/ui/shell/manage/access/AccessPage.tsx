import { SHELL } from '@config'
import type { RoleId } from '@contracts'
import { t } from '@i18n'
import { NEW_GIVE, useAccessView, useGivers, useShellPlace, useTemplateHints, type AccessTemplate, type AccessView, type GiveDraft } from '@logic'
import { ArrowRight, ChevronLeft, Search, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton, Input, SearchField, Tab, TabList, TabPanel, Tabs } from 'react-aria-components'
import { RowListContext, useOpenRow } from '../../../board/day/openRow'
import { useComeUp } from '../../../board/day/comeUp'
import { ChosenRow } from '../../../kit/ChosenRow'
import { GlassCapsule, GlassCircle } from '../../../kit/Glass'
import { OptionsMenu, type OptionRow } from '../../../kit/OptionsMenu'
import { FailureNotice, LoadingNotice } from '../../../patterns/Notices'
import { PageFrame, PageHeading } from '../../PageFrame'
import { usePageScroll } from '../../pageScroll'
import { CapsuleButton } from '../CapsuleButton'
import { FootCapsule } from './FootCapsule'
import { GiveSheet } from './GiveSheet'
import { PeopleAccess } from './PeopleAccess'
import { TemplatePage } from './TemplatePage'
import { TemplateSheet } from './TemplateSheet'

// "הרשאות" (D-612): two lists with their names on top, as the people's screen has (D-540): who holds what, and the templates they hold
// it by. Each list's own capsule at the foot adds to it.

const ICON = 20
const ALL = 'all'
const HEADINGS_PX = 60
const TITLE =
  'flex cursor-pointer items-center gap-xs -mx-sm rounded-control px-sm py-xs text-title font-bold tracking-tight text-text-faint outline-focus outline-offset-2 data-focus-visible:outline-2 data-selected:text-text'

type List = 'people' | 'templates'

function TemplateRows({ templates, onOpen }: { readonly templates: readonly AccessTemplate[]; readonly onOpen: (roleId: RoleId) => void }) {
  return (
    <ul aria-label={t('access.templates')} className="flex flex-col">
      {templates.map(({ role, isDefault, holders }) => (
        <li key={role.id} className="border-b border-divider last:border-b-0">
          <AriaButton
            onPress={() => {
              onOpen(role.id)
            }}
            className="flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-control px-sm py-sm text-start outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-board-away"
          >
            <span className="flex min-w-none flex-1 items-baseline gap-sm">
              <span className="min-w-none truncate text-heading">{role.name}</span>
              {isDefault ? <span className="shrink-0 text-small text-text-muted">{t('access.default')}</span> : null}
            </span>
            <span className="shrink-0 text-body text-text-muted tabular-nums">{holders.length}</span>
            <ChevronLeft aria-hidden size={18} className="shrink-0 text-text-faint" />
          </AriaButton>
        </li>
      ))}
    </ul>
  )
}

/** The people, inside the page that scrolls: a row that opens under the capsule brings the list up. */
function PeopleList(props: { readonly view: AccessView; readonly query: string; readonly only: RoleId | null; readonly onChange: (draft: GiveDraft) => void }) {
  const page = usePageScroll()
  const { onRow } = useComeUp(() => page, HEADINGS_PX)
  const rows = useOpenRow(onRow)
  return (
    <RowListContext value={rows}>
      <PeopleAccess {...props} />
    </RowListContext>
  )
}

export function AccessPage() {
  const place = useShellPlace()
  const view = useAccessView()
  const hints = useTemplateHints()
  const givers = useGivers()
  const [list, setList] = useState<List>('people')
  const [at, setAt] = useState<RoleId | null>(null)
  const [query, setQuery] = useState<string | null>(null)
  const [only, setOnly] = useState<RoleId | null>(null)
  const [giving, setGiving] = useState<GiveDraft | null>(null)
  const [making, setMaking] = useState(false)
  const templates = view.status === 'ready' ? view.value.templates : []
  const opened = templates.find((template) => template.role.id === at)
  if (view.status === 'ready' && opened !== undefined) {
    return (
      <TemplatePage
        key={opened.role.id}
        template={opened}
        view={view.value}
        onBack={() => {
          setAt(null)
        }}
        onPeople={() => {
          setOnly(opened.role.id)
          setQuery(null)
          setList('people')
          setAt(null)
        }}
        onOpen={setAt}
      />
    )
  }
  const chosen = templates.find((template) => template.role.id === only)
  const clear = () => {
    setOnly(null)
  }
  const filter: readonly OptionRow[] = [
    {
      key: 'template',
      labelKey: 'access.template',
      value: chosen?.role.name ?? t('access.all'),
      changed: chosen !== undefined,
      chips: chosen === undefined ? [] : [{ key: chosen.role.id, text: chosen.role.name, reset: clear }],
      choices: {
        selected: chosen?.role.id ?? ALL,
        options: [{ key: ALL, label: t('access.all') }, ...templates.map(({ role }) => ({ key: role.id, label: role.name }))],
        onChange: (key) => {
          setOnly(templates.find((template) => template.role.id === key)?.role.id ?? null)
        },
      },
    },
  ]
  const tray =
    list === 'people' ? (
      givers.people.length === 0 ? null : (
        <FootCapsule
          label={t('access.new')}
          onPress={() => {
            setGiving(NEW_GIVE)
          }}
        />
      )
    ) : hints.create && templates.length > 0 ? (
      <FootCapsule
        label={t('access.newTemplate')}
        onPress={() => {
          setMaking(true)
        }}
      />
    ) : null
  return (
    <PageFrame tray={tray}>
      <PageHeading opens className="sr-only">
        {t('access.title')}
      </PageHeading>
      <Tabs
        selectedKey={list}
        onSelectionChange={(key) => {
          setList(key === 'templates' ? 'templates' : 'people')
        }}
        className="contents"
      >
        <header className="-ms-md flex min-h-touch items-center gap-2xs">
          <GlassCircle quiet labelKey="shell.back" onPress={place.closePage}>
            <ArrowRight aria-hidden size={SHELL.cornerIconPx} />
          </GlassCircle>
          <TabList aria-label={t('access.title')} className="flex min-w-none flex-1 items-center gap-lg px-sm">
            <Tab id="people" className={TITLE}>
              {t('access.title')}
            </Tab>
            <Tab id="templates" className={TITLE}>
              {t('access.templates')}
            </Tab>
          </TabList>
          {list === 'people' ? (
            <GlassCapsule>
              <CapsuleButton
                labelKey="access.search"
                pressed={query !== null}
                onPress={() => {
                  setQuery(query === null ? '' : null)
                }}
              >
                <Search aria-hidden size={ICON} />
              </CapsuleButton>
              <OptionsMenu labelKey="access.options" icon={<SlidersHorizontal aria-hidden size={ICON} />} rows={filter} footer={[]} />
            </GlassCapsule>
          ) : null}
        </header>
        <TabPanel key={list} id={list} className="flex flex-col gap-md outline-focus outline-offset-2 data-focus-visible:outline-2">
          {view.status === 'failed' ? (
            <FailureNotice error={view.error} />
          ) : view.status === 'loading' ? (
            <LoadingNotice />
          ) : list === 'templates' ? (
            <TemplateRows templates={templates} onOpen={setAt} />
          ) : (
            <>
              <ChosenRow rows={filter} onClear={clear} className="px-xs" />
              {query === null ? null : (
                <SearchField
                  aria-label={t('access.search')}
                  // The field takes the keyboard as it opens: the search is what the press asked for.
                  autoFocus
                  value={query}
                  onChange={setQuery}
                  className="flex h-touch min-w-none items-center gap-sm rounded-full bg-inner px-lg outline-focus has-data-focus-visible:outline-2"
                >
                  <Search aria-hidden size={ICON} className="shrink-0 text-text-muted" />
                  <Input
                    name="search"
                    autoComplete="off"
                    enterKeyHint="search"
                    placeholder={t('access.search')}
                    className="h-full w-full min-w-none flex-1 bg-transparent text-input text-text outline-none placeholder:text-text-muted"
                  />
                </SearchField>
              )}
              <PeopleList view={view.value} query={query ?? ''} only={chosen?.role.id ?? null} onChange={setGiving} />
            </>
          )}
        </TabPanel>
      </Tabs>
      {giving === null || view.status !== 'ready' ? null : (
        <GiveSheet
          view={view.value}
          start={giving}
          onClose={() => {
            setGiving(null)
          }}
        />
      )}
      {making ? (
        <TemplateSheet
          templates={templates}
          like={templates.find((template) => template.isDefault) ?? templates[0] ?? null}
          onClose={() => {
            setMaking(false)
          }}
          onMade={setAt}
        />
      ) : null}
    </PageFrame>
  )
}
