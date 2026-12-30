import { FEATURE_IDS, PANEL_IDS } from '@config'
import type { Leave, LeaveId } from '@contracts'
import { t } from '@i18n'
import { requestPart, useFeature, useLeaveTypes, useMyLeaves, usePanel, useShellPlace, type RequestPart } from '@logic'
import { useState } from 'react'
import { LeaveRows } from '../../board/day/LeaveRows'
import { PersonRow } from '../../kit/PersonRow'
import { LeaveBadge } from '../../modules/leaves/LeaveMarks'
import { leaveDatesText, leaveDaysText, typeNameOf } from '../../modules/leaves/leaveText'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { Segmented } from '../../primitives/Segmented'
import { PageFrame } from '../PageFrame'
import { PageTop } from '../manage/PageTop'

// "כל הבקשות" (the handoff's All requests, D-488): the soldier's own leaves in two parts, "פתוחות" (waiting, and approved
// ones not yet over, the earliest first) and "היסטוריה" (the rest, the last changed first, D-167). A row is the type, the
// days and how many, and the badge; it opens the leave's card. The part shown is the page's own state: it always opens on
// "פתוחות", where what may still change is.

const SEPARATOR = ' · '
const NO_TYPES: readonly never[] = []

const PARTS = [
  { id: 'open', labelKey: 'me.openTab', icon: null },
  { id: 'history', labelKey: 'me.historyTab', icon: null },
] as const

function Rows({ leaves, named, emptyKey }: { readonly leaves: readonly Leave[]; readonly named: LeaveId | null; readonly emptyKey: 'me.noOpenRequests' | 'me.emptyHistory' }) {
  const panel = usePanel()
  const types = useLeaveTypes()
  const rows = useFeature(FEATURE_IDS.phoneBoard)
  const typeList = types.status === 'ready' ? types.value : NO_TYPES
  if (leaves.length === 0) return <p className="py-sm text-body text-text-muted">{t(emptyKey)}</p>
  if (rows) return <LeaveRows leaves={leaves} own named={named} />
  return (
    <ul className="flex flex-col">
      {leaves.map((leave) => (
        <li key={leave.id}>
          <PersonRow
            name={typeNameOf(typeList.find((type) => type.id === leave.leave_type_id) ?? null)}
            detail={[leaveDatesText(leave), leaveDaysText(leave)].join(SEPARATOR)}
            trailing={<LeaveBadge status={leave.status} />}
            onPress={() => {
              panel.open(PANEL_IDS.leaves, { entity: leave.id })
            }}
          />
        </li>
      ))}
    </ul>
  )
}

export function MyRequestsPage() {
  const mine = useMyLeaves()
  const { request } = useShellPlace()
  // A notification leads to its request, in the part that holds it (D-523); otherwise the page opens on "פתוחות".
  const [chosen, setPart] = useState<RequestPart | null>(null)
  const part = chosen ?? (mine.status === 'ready' ? requestPart(mine.value, request) : null) ?? 'open'
  const rows = useFeature(FEATURE_IDS.phoneBoard)
  return (
    <PageFrame>
      <PageTop titleKey="me.myRequests" />
      <Segmented labelKey="me.requestsTabs" options={PARTS} value={part} onChange={setPart} />
      <section aria-label={t(part === 'open' ? 'me.openTab' : 'me.historyTab')} className={`flex flex-col ${rows ? '' : 'rounded-card bg-surface px-lg py-xs'}`}>
        {mine.status === 'failed' ? (
          <FailureNotice error={mine.error} />
        ) : mine.status === 'loading' ? (
          <LoadingNotice />
        ) : part === 'open' ? (
          <Rows leaves={mine.value.open} named={request} emptyKey="me.noOpenRequests" />
        ) : (
          <Rows leaves={mine.value.history} named={request} emptyKey="me.emptyHistory" />
        )}
      </section>
    </PageFrame>
  )
}
