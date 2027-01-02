import type { Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  calendarEvents,
  matchesName,
  useLeaveTypeGroups,
  useLeaveTypes,
  usePendingRequests,
  useRowActions,
  useSoldiersWithArchived,
  useToday,
  useWaiting,
} from '@logic'
import { useMemo } from 'react'
import { RowListContext, useOpenRow } from '../../board/day/openRow'
import { useComeUp } from '../../board/day/comeUp'
import { EventRows } from '../../board/day/EventRows'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { usePageScroll } from '../pageScroll'
import { RequestsScope } from '../today/RequestsScope'
import { Joins } from './Joins'

// What waits for the reader's answer, and nothing else (D-536): who asks to join, for who lets people in, and then who asks for
// a leave. An answered request keeps its place for the seconds it can be taken back, and is gone; what became of it is among
// its soldier's.

const NONE: readonly never[] = []
const HEADINGS_PX = 60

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
      <RowListContext value={rows}>
        {waiting.admits ? <Joins query={query} /> : null}
        {waiting.answers ? <Leaves query={query} /> : null}
      </RowListContext>
    </RequestsScope>
  )
}
