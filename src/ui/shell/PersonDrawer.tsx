import { ARCHIVE_ENTITY, FEATURE_IDS, NEW_ENTITY, PANEL_IDS, TODAY } from '@config'
import { SoldierId, type Soldier } from '@contracts'
import { t } from '@i18n'
import {
  fullName,
  isBeforeDay,
  selectDay,
  selectionCovers,
  useFeature,
  useLeaveCreation,
  usePanel,
  usePerson,
  useSoldierDays,
  useLeaveTypes,
  type DaySelection,
  type Person,
} from '@logic'
import { Suspense, useEffect, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { CardDoor } from '../kit/Card'
import { DayStrip } from '../kit/DayStrip'
import { useFullStop } from '../kit/drawerStop'
import { StopDrawer } from '../kit/StopDrawer'
import { leaveDaysText } from '../modules/leaves/leaveText'
import { ActionMenu } from '../patterns/ActionMenu'
import { deferred } from '../patterns/deferred'
import { LoadingNotice } from '../patterns/Notices'
import { UNIT_STATE_KEYS } from '../patterns/units'
import { moveText } from './today/moveText'
import { standingOf } from './today/standing'
import { SoldierArchiveDrawer } from './manage/ArchiveDrawers'
import { EditControls, ProfileBody } from './person/Profile'
import { useCardActions } from './person/useCardActions'
import { useProfileEdit, type ProfileEdit } from './person/useProfileEdit'

// The person card (the handoff's Person card, D-482): one component, two heights. At half height, where the soldier is
// placed, their tags, their personal number and phone with copy, where they are now and their next 14 days, whose days
// are chosen for a new leave. "כרטיס מלא" grows it to the full card: details, tags, placement, seniority, access and
// history, each section by its own permission (D-096). The rare actions are behind "⋯": unlinking the account and,
// last, archiving (D-461). Opened from any name, `panel=soldiers&entity=<id>`.

const SoldierPage = deferred(() => import('../modules/soldiers/SoldierPage').then((module) => module.FullCard))

const SEPARATOR = ' · '
const WORD = ' '
const NO_ROWS: readonly never[] = []

/** Where the soldier is and their next 14 days, for who reads their leaves; days chosen there become a new leave. */
function Days({ soldier }: { readonly soldier: Soldier }) {
  const panel = usePanel()
  const days = useSoldierDays(soldier.id, TODAY.stripDays)
  const types = useLeaveTypes()
  const creation = useLeaveCreation([soldier])
  const [selection, setSelection] = useState<DaySelection | null>(null)
  const says = useFeature(FEATURE_IDS.phoneBoard)
  if (days === null) return null
  if (days.status !== 'ready') return <LoadingNotice />
  const { today, move } = days.value
  const standing = standingOf(today, days.value.days, types.status === 'ready' ? types.value : NO_ROWS)
  if (standing === null) return null
  const creates = creation.soldiers.some((candidate) => candidate.id === soldier.id)
  return (
    <section className="flex flex-col gap-md rounded-card bg-surface p-lg">
      <p className="text-body font-semibold tabular-nums">{says ? (move === null ? standing.next : moveText(move)) : [standing.place, standing.next].join(SEPARATOR)}</p>
      <DayStrip
        days={standing.days}
        today={today}
        labelKey="myLeaves.nextDaysTitle"
        select={
          creates
            ? {
                covers: (day) => selectionCovers(selection, day),
                allows: (day) => !isBeforeDay(day, today),
                onDay: (day) => {
                  setSelection(selectDay(selection, day))
                },
              }
            : null
        }
      />
      {selection === null ? null : (
        <AriaButton
          onPress={() => {
            panel.open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft: { soldier_id: soldier.id, start_date: selection.start, end_date: selection.end } })
          }}
          className="inline-flex min-h-tab w-full cursor-pointer items-center justify-center rounded-full bg-action-solid px-xl text-body font-bold text-on-action shadow-primary outline-focus outline-offset-2 data-focus-visible:outline-2"
        >
          <span className="truncate tabular-nums">
            {[[t('manage.person.leaveFor'), soldier.first_name].join(WORD), leaveDaysText({ start_date: selection.start, end_date: selection.end })].join(SEPARATOR)}
          </span>
        </AriaButton>
      )}
    </section>
  )
}

/** The full card's sections, once it is asked for. */
function Full({ soldier }: { readonly soldier: Soldier }) {
  return (
    <Suspense fallback={<LoadingNotice />}>
      <SoldierPage soldier={soldier} />
    </Suspense>
  )
}

function Card({ person, edit }: { readonly person: Person; readonly edit: ProfileEdit }) {
  const grow = useFullStop()
  const [full, setFull] = useState(false)
  const { soldier } = person
  // The edit asks for the full stop: its fields are more than half a screen (D-477).
  const { editing } = edit
  useEffect(() => {
    if (editing) grow()
  }, [editing, grow])
  return (
    <div className="flex flex-col gap-lg">
      <ProfileBody edit={edit} tags={person.tags} expanded={false} />
      {editing ? null : <Days soldier={soldier} />}
      {editing ? null : full ? (
        <Full soldier={soldier} />
      ) : (
        <CardDoor
          labelKey="manage.person.full"
          onPress={() => {
            setFull(true)
            grow()
          }}
        />
      )}
    </div>
  )
}

function PersonCard({ person, onClose }: { readonly person: Person; readonly onClose: () => void }) {
  const { actions, dialog } = useCardActions(person.soldier, onClose)
  const edit = useProfileEdit(person.soldier)
  const unit = person.unit.kind === 'unit' ? person.unit.unit.name : t(UNIT_STATE_KEYS[person.unit.kind])
  const detail = [...(person.rank === null ? [] : [person.rank.title]), unit].join(SEPARATOR)
  // The pencil sits beside "⋯"; while editing, ✕ and ✓ take both places (the handoff's edit mode, OI-401).
  const tools = edit.editing ? <EditControls edit={edit} /> : <EditControls edit={edit} after={<ActionMenu labelKey="common.actions" actions={actions} variant="circle" />} />
  return (
    <StopDrawer inUrl title={fullName(person.soldier)} detail={detail} onClose={onClose} tools={tools}>
      <Card person={person} edit={edit} />
      {dialog}
    </StopDrawer>
  )
}

function PersonOf({ id, onClose }: { readonly id: SoldierId; readonly onClose: () => void }) {
  const person = usePerson(id)
  if (person.status === 'ready' && person.value !== null) return <PersonCard person={person.value} onClose={onClose} />
  return <NotFound loading={person.status !== 'ready'} onClose={onClose} />
}

function NotFound({ loading, onClose }: { readonly loading: boolean; readonly onClose: () => void }) {
  return (
    <StopDrawer inUrl title={t('manage.person.title')} onClose={onClose}>
      {loading ? <LoadingNotice /> : <p className="text-body text-text-muted">{t('soldiers.notFound')}</p>}
    </StopDrawer>
  )
}

/** The soldiers' drawers of the new interface: the person card, and the soldiers' archive (D-482). */
export function PersonDrawer() {
  const panel = usePanel()
  if (panel.panel !== PANEL_IDS.soldiers || panel.entity === null || panel.entity === NEW_ENTITY) return null
  if (panel.entity === ARCHIVE_ENTITY) return <SoldierArchiveDrawer onClose={panel.close} />
  // Any other entity the address may hold (a round plan's) names no soldier (D-076).
  const id = SoldierId.safeParse(panel.entity)
  if (!id.success) return <NotFound loading={false} onClose={panel.close} />
  return <PersonOf key={id.data} id={id.data} onClose={panel.close} />
}
