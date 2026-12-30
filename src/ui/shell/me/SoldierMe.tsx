import { NEW_ENTITY, PANEL_IDS } from '@config'
import type { AuthIdentity, LeaveId, SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, markDay, useMyLeaves, useMyLeavesAccess, useMyRotation, usePanel, usePerson, useToday, type DaySelection, type Person } from '@logic'
import { CalendarDays, ChevronDown, ClipboardList } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { LeaveRows } from '../../board/day/LeaveRows'
import { PagePart } from '../../kit/PagePart'
import { Tray } from '../../kit/Tray'
import { daysShortText, daysSpanText } from '../../patterns/dates'
import { useIsDesktop } from '../../patterns/media'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { UNIT_STATE_KEYS } from '../../patterns/units'
import { IconButton } from '../../primitives/Button'
import { useShellChrome } from '../chrome'
import { PageFrame, PageHead, PageHeading } from '../PageFrame'
import { EditControls, ProfileBody } from '../person/Profile'
import { useProfileEdit } from '../person/useProfileEdit'
import { AccountHead } from './AccountHead'
import { Preferences } from './PreferencesPage'
import { RoundCalendar } from './RoundCalendar'

// "אני" of a soldier (D-533): one page that is their profile. Who they are, their round as a calendar, every request they
// ever made, and at the foot what is theirs to set. Days marked in the calendar become a request: the bar folds and the
// action circle carries them.

const SEPARATOR = ' · '

function Profile({ person }: { readonly person: Person }) {
  const edit = useProfileEdit(person.soldier)
  // A unit they may not read is not written as an unknown one: they know it.
  const unit = person.unit.kind === 'unit' ? [person.unit.unit.name] : person.unit.kind === 'unknown' ? [] : [t(UNIT_STATE_KEYS[person.unit.kind])]
  const line = [...(person.rank === null ? [] : [person.rank.title]), ...unit].join(SEPARATOR)
  return (
    <section aria-labelledby="me-name" className="flex flex-col gap-md">
      <PageHead>
        <PageHeading className="truncate text-title font-bold tracking-tight">
          <span id="me-name">{fullName(person.soldier)}</span>
        </PageHeading>
      </PageHead>
      <div className="flex items-center justify-between gap-sm">
        <p className="min-w-none truncate text-body text-text-muted">{line}</p>
        <EditControls edit={edit} />
      </div>
      <ProfileBody edit={edit} tags={person.tags} expanded known />
    </section>
  )
}

function OwnProfile({ soldierId, identity }: { readonly soldierId: SoldierId; readonly identity: AuthIdentity }) {
  const person = usePerson(soldierId)
  // A soldier who may not read their own record still has their account here (D-076).
  if (person.status !== 'ready' || person.value === null) return <AccountHead identity={identity} />
  return <Profile person={person.value} />
}

/** The days marked, on the action circle of the bar, for as long as they are. */
function useAsking(marked: DaySelection | null, onAsk: () => void, onClear: () => void): void {
  const { ask } = useShellChrome()
  useEffect(() => {
    ask(marked === null ? null : { text: daysShortText(marked.start, marked.end), onAsk, onClear })
    return () => {
      ask(null)
    }
  }, [ask, marked, onAsk, onClear])
}

export interface SoldierMeProps {
  readonly identity: AuthIdentity
  readonly soldierId: SoldierId
  /** Whether they may ask for a leave now. */
  readonly requests: boolean
}

export function SoldierMe({ identity, soldierId, requests }: SoldierMeProps) {
  const panel = usePanel()
  const today = useToday()
  const mine = useMyLeavesAccess()
  const rotation = useMyRotation()
  const leaves = useMyLeaves()
  const wide = useIsDesktop()
  const [whole, setWhole] = useState(false)
  const [marked, setMarked] = useState<DaySelection | null>(null)
  const [named, setNamed] = useState<LeaveId | null>(null)
  const clear = useCallback(() => {
    setMarked(null)
  }, [])
  const led = useCallback(() => {
    setNamed(null)
  }, [])
  const { open } = panel
  const askFor = useCallback(() => {
    if (marked === null) return
    open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft: { soldier_id: soldierId, start_date: marked.start, end_date: marked.end } })
    setMarked(null)
  }, [marked, open, soldierId])
  useAsking(wide ? null : marked, askFor, clear)
  const reads = mine?.view === true
  const all = leaves.status === 'ready' ? leaves.value.all : null
  return (
    <PageFrame
      // A wide screen has no bar to carry them.
      tray={
        wide && marked !== null ? (
          <Tray
            labelKey="today.selection"
            action={[t('today.requestDays'), daysSpanText(marked.start, marked.end)].join(SEPARATOR)}
            onAction={askFor}
            clearKey="today.clearSelection"
            onClear={clear}
          />
        ) : null
      }
    >
      <div
        className="flex flex-col gap-2xl"
        onKeyDown={(event) => {
          if (event.key === 'Escape') clear()
        }}
      >
        <OwnProfile soldierId={soldierId} identity={identity} />
        {reads && rotation !== null && today !== null ? (
          <PagePart
            Icon={CalendarDays}
            title={t('me.myRotation')}
            aside={
              rotation.status === 'ready' ? (
                <IconButton
                  labelKey="me.wholeRound"
                  aria-expanded={whole}
                  onPress={() => {
                    setWhole(!whole)
                  }}
                >
                  <ChevronDown aria-hidden size={20} className={`transition-transform duration-ui ease-standard motion-reduce:transition-none ${whole ? 'rotate-180' : ''}`} />
                </IconButton>
              ) : null
            }
          >
            {rotation.status === 'failed' ? (
              <FailureNotice error={rotation.error} />
            ) : rotation.status === 'loading' ? (
              <LoadingNotice />
            ) : (
              <RoundCalendar
                round={rotation.value.round}
                whole={whole}
                today={today}
                marked={marked}
                onMark={
                  requests
                    ? (day) => {
                        setMarked(markDay(marked, day))
                      }
                    : null
                }
                onLeave={(id) => {
                  clear()
                  // A request opens in the list below; a leave of the round is in no list, and has its own card.
                  if (all?.some((leave) => leave.id === id) === true) setNamed(id)
                  else open(PANEL_IDS.leaves, { entity: id })
                }}
              />
            )}
          </PagePart>
        ) : null}
        {reads ? (
          <PagePart Icon={ClipboardList} title={t('me.myRequests')}>
            {leaves.status === 'failed' ? (
              <FailureNotice error={leaves.error} />
            ) : all === null ? (
              <LoadingNotice />
            ) : all.length === 0 ? (
              <p className="text-body text-text-muted">{t('me.noRequests')}</p>
            ) : (
              <LeaveRows leaves={all} own named={named} onLed={led} />
            )}
          </PagePart>
        ) : null}
        <div className="flex flex-col gap-lg border-t border-divider-strong pt-xl">
          <Preferences identity={identity} />
        </div>
      </div>
    </PageFrame>
  )
}
