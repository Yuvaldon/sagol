import { PANEL_IDS, TODAY, TWO_SCREENS } from '@config'
import type { Soldier } from '@contracts'
import { t } from '@i18n'
import { fullName, useOpenPerson, usePanel, usePerson, useRowActions, useSoldierCalendar, useSoldierDays, useToday, type PeopleRow, type Person } from '@logic'
import { CalendarSearch, ChevronDown, IdCard } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { RowListContext, useOpenRow, useUnfolded } from '../../board/day/openRow'
import { EventRows } from '../../board/day/EventRows'
import { ActionMenu } from '../../patterns/ActionMenu'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { Button } from '../../primitives/Button'
import { useSettingsSections } from '../manage/rows'
import { EditControls, ProfileBody } from '../person/Profile'
import { useCardActions } from '../person/useCardActions'
import { useProfileEdit } from '../person/useProfileEdit'
import { moveText } from '../today/moveText'

// A person among the people (D-536): a name on the page's own ground, and all there is about them in its place once it is
// pressed: their tags and phone, where they are today, every request of theirs, and the way to their calendar. Who defines the
// unit also has the full card there, with the permissions, and the archive.

const SEPARATOR = ' · '
const CHEVRON = 20
const ICON = 18
const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const NONE: readonly never[] = []

/** Present or not today, and the next move; nothing for who does not read the soldier's leaves (rule 4). */
function Whereabouts({ soldier }: { readonly soldier: Soldier }) {
  const days = useSoldierDays(soldier.id, TODAY.stripDays)
  if (days === null || days.status !== 'ready') return null
  const [first] = days.value.days
  if (first === undefined) return null
  const present = first.state === 'base' || first.state === 'pending'
  const { move } = days.value
  return (
    <p className="flex items-center gap-sm text-body tabular-nums">
      <span aria-hidden className={`size-dot shrink-0 rounded-full ${present ? 'bg-board-present' : 'border border-text-muted'}`} />
      {[t(present ? 'me.dayKinds.present' : 'me.dayKinds.home'), ...(move === null ? [] : [moveText(move)])].join(SEPARATOR)}
    </p>
  )
}

/** Every request of theirs, the latest first: a few, and the rest by a press. */
function Requests({ soldier }: { readonly soldier: Soldier }) {
  const today = useToday()
  const calendar = useSoldierCalendar(soldier.id)
  const [whole, setWhole] = useState(false)
  const events = useMemo(() => (calendar.status === 'ready' ? calendar.value.events.filter((event) => event.request).toReversed() : NONE), [calendar])
  const actionsOf = useRowActions(useMemo(() => events.map((event) => event.leave), [events]))
  const rows = useOpenRow()
  if (calendar.status === 'failed') return <FailureNotice error={calendar.error} />
  if (calendar.status === 'loading' || today === null) return <LoadingNotice />
  if (events.length === 0) return null
  const shown = whole ? events : events.slice(0, TWO_SCREENS.shownRequests)
  const more = events.length - shown.length
  return (
    <section className="flex flex-col gap-2xs">
      <h3 className="text-small font-bold text-text-muted">{t('screens.requests')}</h3>
      <RowListContext value={rows}>
        <EventRows events={shown} today={today} actionsOf={actionsOf} soldierOf={null} />
      </RowListContext>
      {more === 0 ? null : (
        <Button
          onPress={() => {
            setWhole(true)
          }}
        >
          {[t('screens.moreRequests'), String(more)].join(' ')}
        </Button>
      )}
    </section>
  )
}

function Card({ person }: { readonly person: Person }) {
  const { soldier } = person
  const panel = usePanel()
  const edit = useProfileEdit(soldier)
  const { actions, dialog } = useCardActions(soldier, () => undefined)
  const openPerson = useOpenPerson()
  const defines = useSettingsSections().length > 0
  return (
    <div className="flex flex-col gap-lg px-sm pt-xs pb-xl">
      <div className="flex items-center justify-between gap-sm">
        <Whereabouts soldier={soldier} />
        <span className="flex flex-1 justify-end">
          <EditControls edit={edit} after={actions.length === 0 ? null : <ActionMenu labelKey="common.actions" actions={actions} />} />
        </span>
      </div>
      <ProfileBody edit={edit} tags={person.tags} expanded={false} known />
      {edit.editing ? null : (
        <>
          <div className="grid grid-flow-col auto-cols-fr gap-sm">
            <Button
              variant="tile"
              onPress={() => {
                openPerson(soldier.id)
              }}
            >
              <CalendarSearch aria-hidden size={ICON} />
              {t('screens.viewCalendar')}
            </Button>
            {defines ? (
              <Button
                variant="tile"
                onPress={() => {
                  panel.open(PANEL_IDS.soldiers, { entity: soldier.id })
                }}
              >
                <IdCard aria-hidden size={ICON} />
                {t('manage.person.full')}
              </Button>
            ) : null}
          </div>
          <Requests soldier={soldier} />
        </>
      )}
      {dialog}
    </div>
  )
}

function Opened({ soldier }: { readonly soldier: Soldier }) {
  const person = usePerson(soldier.id)
  if (person.status === 'failed') return <FailureNotice error={person.error} />
  if (person.status === 'loading' || person.value === null) return <LoadingNotice />
  return <Card person={person.value} />
}

export interface PersonRowProps {
  readonly row: PeopleRow
  readonly open: boolean
  readonly onToggle: () => void
}

export function PersonRow({ row, open, onToggle }: PersonRowProps) {
  const { shown, folding } = useUnfolded(open)
  const panel = useId()
  const { soldier } = row
  const detail = [...(row.rank === null ? [] : [row.rank.title]), ...(open ? [] : row.tags), ...(soldier.status === 'inactive' ? [t('manage.people.inactiveMark')] : [])].join(SEPARATOR)
  return (
    <li className="border-b border-divider last:border-b-0">
      <AriaButton
        aria-expanded={open}
        {...(shown ? { 'aria-controls': panel } : {})}
        onPress={onToggle}
        className={`flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-control px-sm text-start data-pressed:bg-board-away ${FOCUS}`}
      >
        <span className="flex min-w-none flex-1 items-baseline gap-sm">
          <span className={`shrink-0 text-heading ${open ? 'font-bold' : ''}`}>{fullName(soldier)}</span>
          {detail === '' ? null : <span className="min-w-none truncate text-small text-text-muted">{detail}</span>}
        </span>
        <ChevronDown aria-hidden size={CHEVRON} strokeWidth={2.2} className={`shrink-0 text-text-faint transition-transform duration-drawer ease-standard motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </AriaButton>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <Opened soldier={soldier} />
          </div>
        </div>
      ) : null}
    </li>
  )
}
