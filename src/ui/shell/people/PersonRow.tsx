import { SHELL, TODAY, TWO_SCREENS } from '@config'
import type { Soldier, SoldierPrivate } from '@contracts'
import { t } from '@i18n'
import {
  fullName,
  presentOn,
  useMovePermissions,
  useOpenPerson,
  useOverlayLayer,
  usePerson,
  useRowActions,
  useSoldierCalendar,
  useSoldierDays,
  useToday,
  useUnits,
  type PeopleRow,
  type Person,
} from '@logic'
import { ArrowLeftRight, CalendarSearch, Check, ChevronDown, Copy, Pencil, Phone } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { RowListContext, useOpenRow, useUnfolded } from '../../board/day/openRow'
import { EventRows } from '../../board/day/EventRows'
import { ActionMenu, type RowAction } from '../../patterns/ActionMenu'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { unitStateLabel } from '../../patterns/units'
import { Button } from '../../primitives/Button'
import { MoveDialog } from '../manage/MoveDialog'
import { TagList } from '../person/Profile'
import { useCardActions } from '../person/useCardActions'
import { useProfileEdit, type ProfileEdit } from '../person/useProfileEdit'
import { moveShortText } from '../today/moveText'
import { Fact } from './Fact'
import { PersonEdit } from './PersonEdit'

// A person among the people (D-547): a name on the page's own ground, and all there is about them in its place once it is
// pressed, up to the top of the page: where they are, their tags, their phone and number, every request of theirs, and the way
// to their calendar. Their name stays above it all and folds it. What may be done with them is behind the three dots, and an
// edit takes the same place.

const SEPARATOR = ' · '
const COMMA = ', '
const CHEVRON = 20
const ICON = 18
const MENU_ICON = 16
const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const NONE: readonly never[] = []
const VALUE = 'flex min-h-touch min-w-none cursor-pointer items-center gap-md rounded-control text-body font-bold tabular-nums outline-focus'

/** The one line of where they are: the mark says whether they are present, and the words say when that changes (rule 4). */
function Whereabouts({ soldier }: { readonly soldier: Soldier }) {
  const days = useSoldierDays(soldier.id, TODAY.stripDays)
  if (days === null || days.status !== 'ready') return null
  const [first] = days.value.days
  if (first === undefined) return null
  const present = presentOn(first)
  const { move } = days.value
  const state = t(present ? 'me.dayKinds.present' : 'me.dayKinds.home')
  return (
    <p className="flex min-w-none items-center gap-sm text-body tabular-nums">
      <span aria-hidden className={`size-dot shrink-0 rounded-full ${present ? 'bg-board-present' : 'border border-text-muted'}`} />
      {move === null ? (
        state
      ) : (
        <>
          <span className="sr-only">{state}</span>
          {moveShortText(move)}
        </>
      )}
    </p>
  )
}

/** A value that a press copies; the sign beside it says that it was. */
function Copied({ label, value }: { readonly label: string; readonly value: string }) {
  const [answer, setAnswer] = useState<'manage.person.copied' | 'presence.copyFailed' | null>(null)
  useEffect(() => {
    if (answer === null) return undefined
    const timer = setTimeout(() => {
      setAnswer(null)
    }, SHELL.toastMs)
    return () => {
      clearTimeout(timer)
    }
  }, [answer])
  return (
    <>
      <AriaButton
        aria-label={[label, value].join(COMMA)}
        onPress={() => {
          // An insecure page or an old browser has no clipboard at all.
          if (typeof navigator.clipboard?.writeText !== 'function') {
            setAnswer('presence.copyFailed')
            return
          }
          navigator.clipboard.writeText(value).then(
            () => {
              setAnswer('manage.person.copied')
            },
            () => {
              setAnswer('presence.copyFailed')
            },
          )
        }}
        className={`${VALUE} data-focus-visible:outline-2`}
      >
        <span dir="ltr">{value}</span>
        {answer === 'manage.person.copied' ? <Check aria-hidden size={ICON} className="shrink-0 text-action-solid" /> : <Copy aria-hidden size={ICON} className="shrink-0 text-text-muted" />}
      </AriaButton>
      <span role="status" className="sr-only">
        {answer === null ? null : t(answer)}
      </span>
    </>
  )
}

function Facts({ person, details }: { readonly person: Person; readonly details: SoldierPrivate | null }) {
  const openPerson = useOpenPerson()
  const phone = details?.phone ?? ''
  const personalId = details?.personal_id ?? ''
  const place = [...(person.unit.kind === 'none' && person.rank !== null ? [] : [unitStateLabel(person.unit)]), ...(person.rank === null ? [] : [person.rank.title])].join(COMMA)
  return (
    <div className="flex flex-col">
      {phone === '' ? null : (
        <Fact labelKey="soldiers.phone">
          <a href={`tel:${phone}`} className={`${VALUE} focus-visible:outline-2`}>
            <span dir="ltr">{phone}</span>
            <Phone aria-hidden size={ICON} className="shrink-0 text-action-solid" />
          </a>
        </Fact>
      )}
      {personalId === '' ? null : (
        <Fact labelKey="soldiers.personalId">
          <Copied label={t('manage.person.copyPersonalId')} value={personalId} />
        </Fact>
      )}
      <Fact labelKey="screens.unitAndRank">
        <span className="min-w-none truncate pe-control text-body">{place}</span>
      </Fact>
      <Fact labelKey="roles.permissions">
        <AriaButton className={`${VALUE} py-xs`}>
          <span className="flex flex-col items-end">
            <span>מ״כ</span>
            {person.soldier.first_name === 'עידו' ? <span className="text-small font-normal text-text-muted">מ״מ · עד שבת 14.11</span> : null}
          </span>
          <ChevronDown aria-hidden size={ICON} className="shrink-0 rotate-90 text-text-faint" />
        </AriaButton>
      </Fact>
      <AriaButton
        onPress={() => {
          openPerson(person.soldier.id)
        }}
        className={`flex min-h-touch cursor-pointer items-center justify-between gap-md rounded-control px-sm text-body text-text-muted data-pressed:bg-board-away ${FOCUS}`}
      >
        {t('screens.viewCalendar')}
        <CalendarSearch aria-hidden size={ICON} className="shrink-0" />
      </AriaButton>
    </div>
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
    <section className="flex flex-col gap-2xs px-sm">
      <h2 className="text-small font-bold text-text-muted">{t('screens.requests')}</h2>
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

/** What may be done with them, in order: an edit, another unit, and the archive last (D-461). */
function usePersonActions(soldier: Soldier, edit: ProfileEdit): { readonly actions: readonly RowAction[]; readonly dialog: ReactNode } {
  const units = useUnits()
  const { moves } = useMovePermissions(useMemo(() => [soldier], [soldier]), units.status === 'ready' ? units.value : NONE)
  const card = useCardActions(soldier, () => undefined)
  const [moving, setMoving] = useState(false)
  return {
    actions: [
      ...(edit.can ? [{ id: 'edit', labelKey: 'common.edit' as const, icon: <Pencil aria-hidden size={MENU_ICON} />, onAction: edit.start }] : []),
      ...(moves(soldier.id)
        ? [
            {
              id: 'move',
              labelKey: 'manage.move.one' as const,
              icon: <ArrowLeftRight aria-hidden size={MENU_ICON} />,
              onAction: () => {
                setMoving(true)
              },
            },
          ]
        : []),
      ...card.actions,
    ],
    dialog: (
      <>
        {card.dialog}
        {moving ? (
          <MoveDialog
            soldierIds={[soldier.id]}
            onClose={() => {
              setMoving(false)
            }}
          />
        ) : null}
      </>
    ),
  }
}

function Card({ person, onEditing }: { readonly person: Person; readonly onEditing: (editing: boolean) => void }) {
  const { soldier } = person
  const edit = useProfileEdit(soldier)
  const { actions, dialog } = usePersonActions(soldier, edit)
  const { editing } = edit
  useEffect(() => {
    onEditing(editing)
    return () => {
      onEditing(false)
    }
  }, [editing, onEditing])
  // The phone's back leaves the edit first, and then folds the row.
  useOverlayLayer(editing, edit.cancel)
  const whereabouts = <Whereabouts soldier={soldier} />
  return (
    <div className="opened-room flex flex-col pb-xl">
      {editing ? (
        <PersonEdit edit={edit} tags={person.tags} rank={person.rank?.title ?? null} whereabouts={whereabouts} />
      ) : (
        <div className="flex flex-col gap-md">
          <div className="flex min-h-touch items-center justify-between gap-sm ps-sm">
            {whereabouts}
            <span className="flex flex-1 justify-end">
              <ActionMenu labelKey="common.actions" actions={actions} />
            </span>
          </div>
          {person.tags.length === 0 ? null : (
            <div className="border-b border-divider px-sm pb-md">
              <TagList tags={person.tags} />
            </div>
          )}
          <Facts person={person} details={edit.viewPrivate ? edit.row : null} />
          <Requests soldier={soldier} />
        </div>
      )}
      {dialog}
    </div>
  )
}

function Opened({ soldier, onEditing }: { readonly soldier: Soldier; readonly onEditing: (editing: boolean) => void }) {
  const person = usePerson(soldier.id)
  if (person.status === 'failed') return <FailureNotice error={person.error} />
  if (person.status === 'loading' || person.value === null) return <LoadingNotice />
  return <Card person={person.value} onEditing={onEditing} />
}

export interface PersonRowProps {
  readonly row: PeopleRow
  readonly open: boolean
  /** Another one is open: this one gives it its place at once. */
  readonly other: boolean
  readonly onToggle: (row: HTMLElement) => void
}

export function PersonRow({ row, open, other, onToggle }: PersonRowProps) {
  const unfolded = useUnfolded(open)
  const shown = unfolded.shown && (open || !other)
  const panel = useId()
  const place = useRef<HTMLLIElement>(null)
  const [editing, setEditing] = useState(false)
  const { soldier } = row
  const detail = [...(row.rank === null ? [] : [row.rank.title]), ...(soldier.status === 'inactive' ? [t('manage.people.inactiveMark')] : [])].join(SEPARATOR)
  return (
    <li ref={place} className="border-b border-divider last:border-b-0">
      {open && editing ? null : (
        <AriaButton
          aria-expanded={open}
          {...(shown ? { 'aria-controls': panel } : {})}
          onPress={() => {
            if (place.current !== null) onToggle(place.current)
          }}
          className={`flex min-h-action w-full min-w-none cursor-pointer items-center gap-md px-sm text-start data-pressed:bg-board-away ${open ? 'sticky top-none z-3 bg-canvas' : 'rounded-control'} ${FOCUS}`}
        >
          <span className="flex min-w-none flex-1 items-baseline gap-sm">
            <span className={`max-w-full shrink-0 truncate text-heading ${open ? 'font-bold' : ''}`}>{fullName(soldier)}</span>
            {detail === '' || open ? null : <span className="min-w-none truncate text-small text-text-muted">{detail}</span>}
          </span>
          <ChevronDown aria-hidden size={CHEVRON} strokeWidth={2.2} className={`shrink-0 text-text-faint transition-transform duration-drawer ease-standard motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </AriaButton>
      )}
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={unfolded.folding} {...(unfolded.folding ? { 'data-folding': '' } : {})}>
          <div>
            <Opened soldier={soldier} onEditing={setEditing} />
          </div>
        </div>
      ) : null}
    </li>
  )
}
