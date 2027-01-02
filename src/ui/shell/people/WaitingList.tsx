import type { Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  calendarEvents,
  matchesName,
  useJumpToBoard,
  useLeaveTypeGroups,
  useLeaveTypes,
  useListPlace,
  usePendingRequests,
  useRowActions,
  useShellPlace,
  useSoldiersWithArchived,
  useToday,
  useWaiting,
} from '@logic'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { RowListContext, useOpenRow } from '../../board/day/openRow'
import { useComeUp } from '../../board/day/comeUp'
import { EventRows } from '../../board/day/EventRows'
import { putAt, topIn } from '../../board/day/sought'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { useShellChrome } from '../chrome'
import { usePageScroll } from '../pageScroll'
import { REQUEST_ATTRIBUTE } from '../today/requestActions'
import { RequestsScope } from '../today/RequestsScope'
import { Joins } from './Joins'

// What waits for the reader's answer, and nothing else (D-536): who asks to join, for who lets people in, and then who asks for
// a leave. An answered request keeps its place for the seconds it can be taken back, and is gone; what became of it is among
// its soldier's.

const NONE: readonly never[] = []
const HEADINGS_PX = 60

function Leaves({ query, page }: { readonly query: string; readonly page: HTMLElement | null }) {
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
  const jump = useJumpToBoard()
  const { request, forgetRequest } = useShellPlace()
  const came = useListPlace()
  const { settle } = useShellChrome()
  // Back from the board the request stands where it stood (D-587), before the list is drawn.
  const placed = useRef(false)
  useLayoutEffect(() => {
    if (came === null || placed.current || page === null) return
    const row = page.querySelector<HTMLElement>(`[${REQUEST_ATTRIBUTE}="${came.request}"]`)
    if (row === null) return
    placed.current = true
    putAt(page, row, came.at)
    settle(page.scrollTop)
  }, [came, page, events, settle])
  if (pending.status === 'failed') return <FailureNotice error={pending.error} />
  if (pending.status === 'loading' || types.status !== 'ready' || groups.status !== 'ready' || soldiers.status !== 'ready' || today === null) return <LoadingNotice />
  return (
    <EventRows
      events={events}
      today={today}
      actionsOf={actionsOf}
      soldierOf={(event) => byId.get(event.leave.soldier_id) ?? null}
      onBoard={(event, row) => {
        jump(event.leave, { at: page === null ? 0 : topIn(page, row), query })
      }}
      led={request}
      onLed={forgetRequest}
    />
  )
}

export function WaitingList({ query }: { readonly query: string }) {
  const waiting = useWaiting()
  const page = usePageScroll()
  const { onRow } = useComeUp(() => page, HEADINGS_PX)
  const rows = useOpenRow(onRow)
  return (
    <RequestsScope>
      {waiting.count === 0 ? <p className="px-sm py-lg text-body text-text-muted">{t('screens.nothingWaits')}</p> : null}
      <RowListContext value={rows}>
        {waiting.admits ? <Joins query={query} /> : null}
        {waiting.answers ? <Leaves query={query} page={page} /> : null}
      </RowListContext>
    </RequestsScope>
  )
}
