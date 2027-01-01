import type { Leave, LeaveType, LeaveTypeGroup, Soldier } from '@contracts'
import { FEATURE_IDS } from '@config'
import { t } from '@i18n'
import { useFeature, useLeave, useLeaveMove, useLeaveTypeGroups, useLeaveTypes, useRowActions, useSoldiersWithArchived, useToday, type RowStep } from '@logic'
import { Clock, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Fold } from '../../board/day/DayGroups'
import { LeaveActions, LeaveFacts } from '../../board/day/LeaveFacts'
import { StopDrawer } from '../../kit/StopDrawer'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { useRequestActions } from '../../shell/today/requestActions'
import { iconOf } from '../../theme/icons'
import { LeaveEditForm } from './LeaveEditForm'
import { LeaveThread } from './LeaveThread'
import { leaveDatesText, personNames, typeNameOf } from './leaveText'

// The leave a press on the gantt opens (D-521): whose it is, its dates, why, and what may be done, which is what the rows
// of every list offer (D-517). A change takes the same drawer, never a second one; any other action closes it first, and
// its question or its toast stands over the board. What happened to the leave and what was written about it are folded.

const CLOCK = 20
const ICON = 18
const STROKE = 2.1
const WORD = ' '
const SEPARATOR = ' · '
const NO_ROWS: readonly never[] = []

interface CardProps {
  readonly leave: Leave
  readonly types: readonly LeaveType[]
  readonly soldiers: readonly Soldier[]
  readonly onAction: (action: RowStep) => void
}

function Card({ leave, types, soldiers, onAction }: CardProps) {
  const today = useToday()
  const written = useFeature(FEATURE_IDS.leaveComments)
  const actionsOf = useRowActions(useMemo(() => [leave], [leave]))
  const move = useLeaveMove(leave)
  const moved = move.status === 'ready' ? move.value : null
  const type = types.find((one) => one.id === leave.leave_type_id) ?? null
  const sign: { readonly Icon: LucideIcon | null } = { Icon: iconOf(type?.icon_key ?? null) }
  if (today === null) return <LoadingNotice />
  return (
    <div className="flex flex-col gap-lg">
      <LeaveFacts leave={leave} today={today} />
      <p className="flex items-center gap-sm text-body">
        {sign.Icon === null ? null : <sign.Icon aria-hidden size={ICON} strokeWidth={STROKE} className="shrink-0 text-text-muted" />}
        <span className="min-w-none flex-1 break-words">{[typeNameOf(type), ...(leave.reason === null ? [] : [leave.reason])].join(SEPARATOR)}</span>
        {leave.status === 'pending' ? (
          <span className="shrink-0 text-status-pending-text">
            <Clock aria-hidden size={CLOCK} strokeWidth={STROKE} />
            <span className="sr-only">{t('board.waits')}</span>
          </span>
        ) : null}
      </p>
      {moved === null ? null : (
        <p className="text-small text-text-muted tabular-nums">{[t('leaves.movedFrom'), leaveDatesText(moved.from), WORD, t('leaves.movedTo'), leaveDatesText(moved.to)].join('')}</p>
      )}
      <LeaveActions leaveId={leave.id} actions={actionsOf(leave.id)} onAction={onAction} />
      <div className="rounded-card bg-surface">
        <Fold label={t(written ? 'leaves.threadTitle' : 'leaves.historyOnly')}>
          <li className="px-lg pb-sm">
            <LeaveThread leave={leave} types={types} nameOf={personNames(soldiers)} titled={false} />
          </li>
        </Fold>
      </div>
    </div>
  )
}

interface LeaveCardProps {
  readonly id: string
  readonly onClose: () => void
}

export function LeaveCard({ id, onClose }: LeaveCardProps) {
  const leave = useLeave(id)
  const soldiers = useSoldiersWithArchived()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const { run } = useRequestActions()
  /** The change opened, counted: opened again on the leave as it is stored, once someone else changed it. */
  const [editing, setEditing] = useState<number | null>(null)
  const people = soldiers.status === 'ready' ? soldiers.value : NO_ROWS
  const waits = leave.status === 'loading' || soldiers.status === 'loading' || types.status === 'loading' || groups.status === 'loading'
  // Names and types are decoration here: whoever may not read them still reads the leave.
  const shownTypes = types.status === 'ready' ? types.value : NO_ROWS
  const shownGroups: readonly LeaveTypeGroup[] = groups.status === 'ready' ? groups.value : NO_ROWS
  return (
    <StopDrawer inUrl title={leave.status === 'ready' && !waits ? personNames(people)(leave.value.soldier_id) : t('leaves.cardTitle')} onClose={onClose}>
      {leave.status === 'failed' ? (
        leave.error.code === 'not_found' ? (
          <p className="text-body text-text-muted">{t('leaves.notFound')}</p>
        ) : (
          <FailureNotice error={leave.error} />
        )
      ) : waits ? (
        <LoadingNotice />
      ) : editing !== null ? (
        <LeaveEditForm
          key={editing}
          leave={leave.value}
          types={shownTypes}
          groups={shownGroups}
          onDone={onClose}
          onReload={() => {
            setEditing(editing + 1)
          }}
        />
      ) : (
        <Card
          leave={leave.value}
          types={shownTypes}
          soldiers={people}
          onAction={(action) => {
            if (action === 'edit' || action === 'askMove') {
              setEditing(0)
              return
            }
            onClose()
            run(action, leave.value)
          }}
        />
      )}
    </StopDrawer>
  )
}
