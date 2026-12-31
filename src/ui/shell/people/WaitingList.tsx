import { PANEL_IDS } from '@config'
import type { AccountLinkRequest, Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  calendarEvents,
  fullName,
  joinGroups,
  matchesName,
  useLeaveTypeGroups,
  useLeaveTypes,
  useLinkAssessments,
  usePanel,
  usePendingLinkRequests,
  usePendingRequests,
  useRowActions,
  useSoldiersWithArchived,
  useToday,
  useWaiting,
  type JoinEntry,
} from '@logic'
import { UserPlus } from 'lucide-react'
import { useMemo } from 'react'
import { RowListContext, useOpenRow } from '../../board/day/openRow'
import { useComeUp } from '../../board/day/comeUp'
import { EventRows } from '../../board/day/EventRows'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { useJoinAnswers, type JoinAnswers } from '../manage/joinAnswers'
import { usePageScroll } from '../pageScroll'
import { RequestsScope } from '../today/RequestsScope'

// What waits for the reader's answer, and nothing else (D-536): who asks to join, for who lets people in, and then who asks for
// a leave. An answered request keeps its place for the seconds it can be taken back, and is gone; what became of it is among
// its soldier's.

const NONE: readonly never[] = []
const WORD = ' '
const ICON = 18
const HEADINGS_PX = 60

function JoinRow({ request, answers }: { readonly request: AccountLinkRequest; readonly answers: JoinAnswers }) {
  const panel = usePanel()
  const name = fullName(request)
  const answer = (labelKey: 'manage.joins.approve' | 'accountLinks.reject', run: (() => void) | null): SwipeAnswer | null =>
    run === null ? null : { label: [t(labelKey), name].join(WORD), onAnswer: run }
  return (
    <SwipeRow
      approve={answer('manage.joins.approve', answers.link)}
      reject={answer('accountLinks.reject', answers.reject)}
      onOpen={() => {
        panel.open(PANEL_IDS.accountLinks, { entity: request.id })
      }}
      on="page"
      layerClassName=""
      className="flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-card px-sm text-start outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-board-away"
    >
      {() => (
        <>
          <span className="flex shrink-0 items-center gap-sm">
            <span aria-hidden className="h-2xl w-xs rounded-full bg-action-solid" />
            <UserPlus aria-hidden size={ICON} strokeWidth={2.1} className="text-action-solid" />
          </span>
          <span className="flex min-w-none flex-1 flex-col">
            <span className="truncate text-heading">{name}</span>
            <span className="truncate text-small text-text-muted">{t('screens.asksToJoin')}</span>
          </span>
        </>
      )}
    </SwipeRow>
  )
}

/** Mounted only for who lets people in. */
function Joins({ query }: { readonly query: string }) {
  const requests = usePendingLinkRequests()
  const pending = requests.status === 'ready' ? requests.value : NONE
  const assessments = useLinkAssessments(pending)
  const { answersOf, dialog } = useJoinAnswers()
  const entries = useMemo((): readonly JoinEntry[] => {
    if (assessments.status !== 'ready') return NONE
    const groups = joinGroups(pending, assessments.value)
    return [...groups.ready, ...groups.review, ...groups.newSoldiers].filter((entry) => matchesName(entry.request, query))
  }, [assessments, pending, query])
  if (requests.status === 'failed') return <FailureNotice error={requests.error} />
  return (
    <>
      {entries.length === 0 ? null : (
        <ul className="flex flex-col divide-y divide-divider border-b border-divider">
          {entries.map((entry) => (
            <li key={entry.request.id}>
              <JoinRow request={entry.request} answers={answersOf(entry)} />
            </li>
          ))}
        </ul>
      )}
      {dialog}
    </>
  )
}

function Leaves({ query }: { readonly query: string }) {
  const pending = usePendingRequests()
  const soldiers = useSoldiersWithArchived()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const today = useToday()
  const byId = useMemo(() => new Map<SoldierId, Soldier>((soldiers.status === 'ready' ? soldiers.value : NONE).map((soldier) => [soldier.id, soldier])), [soldiers])
  const leaves = pending.status === 'ready' ? pending.value : NONE
  const events = useMemo(() => {
    if (types.status !== 'ready' || groups.status !== 'ready') return NONE
    return calendarEvents(leaves, types.value, groups.value).filter((event) => {
      const soldier = byId.get(event.leave.soldier_id)
      return soldier !== undefined && matchesName(soldier, query)
    })
  }, [leaves, types, groups, byId, query])
  const actionsOf = useRowActions(leaves)
  if (pending.status === 'failed') return <FailureNotice error={pending.error} />
  if (pending.status === 'loading' || types.status !== 'ready' || groups.status !== 'ready' || soldiers.status !== 'ready' || today === null) return <LoadingNotice />
  return <EventRows events={events} today={today} actionsOf={actionsOf} soldierOf={(event) => byId.get(event.leave.soldier_id) ?? null} />
}

export function WaitingList({ query }: { readonly query: string }) {
  const waiting = useWaiting()
  const page = usePageScroll()
  const { onRow } = useComeUp(() => page, HEADINGS_PX)
  const rows = useOpenRow(onRow)
  return (
    <RequestsScope>
      {waiting.count === 0 ? <p className="px-sm py-lg text-body text-text-muted">{t('screens.nothingWaits')}</p> : null}
      {waiting.admits ? <Joins query={query} /> : null}
      {waiting.answers ? (
        <RowListContext value={rows}>
          <Leaves query={query} />
        </RowListContext>
      ) : null}
    </RequestsScope>
  )
}
