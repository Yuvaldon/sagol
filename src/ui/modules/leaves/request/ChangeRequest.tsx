import type { AppError, Leave, LeaveType, LeaveTypeGroup } from '@contracts'
import { t } from '@i18n'
import {
  fullName,
  isBeforeDay,
  isRotationLeave,
  leaveEditIssues,
  requestSpan,
  requestTypes,
  useEditLeave,
  useLeave,
  useLeaveChange,
  useLeaveActions,
  useLeaveTypeGroups,
  useLeaveTypes,
  useSession,
  useSoldiersWithArchived,
  useToday,
  valuesOfLeave,
} from '@logic'
import { ArrowUp, Check } from 'lucide-react'
import { useState } from 'react'
import { issueKey } from '../../../errors/messages'
import { RuleGateDialog } from '../../../patterns/rules/RuleGate'
import { useRuleGate } from '../../../patterns/rules/ruleAnswer'
import { Button } from '../../../primitives/Button'
import { RequestSheet, RequestSurface } from './RequestSheet'

// A change of a request (D-544): the form it was written in, with what it holds. It is saved at the version it was opened at,
// and says when an approved one will wait for approval again (D-119). A turn of the round changes only its days (D-481), and so
// does a change that is asked for: the leave stays approved on its own days until it is answered (D-557).

const ICON = 20
const NO_ROWS: readonly never[] = []
const NO_UNTIL = { day: null, roundEnd: false } as const
const WORD = ' '

interface ChangeProps {
  /** Asked of who approves, in place of saved. */
  readonly asks: boolean
  readonly leave: Leave
  readonly groups: readonly LeaveTypeGroup[]
  /** Archived ones too: a leave keeps its type (D-113). */
  readonly types: readonly LeaveType[]
  /** Whose it is, where it is not the reader's own. */
  readonly name: string | null
  readonly onClose: () => void
  readonly onReload: () => void
}

function Change({ asks, leave, groups, types, name, onClose, onReload }: ChangeProps) {
  // What was opened: a change from another tab never replaces what is being written.
  const [opened] = useState(leave)
  const today = useToday()
  const edit = useEditLeave()
  const change = useLeaveChange()
  const gate = useRuleGate()
  const actions = useLeaveActions(opened)
  const [values, setValues] = useState(() => valuesOfLeave({ ...opened, ...(asks ? opened.asked_change : null) }))
  const [refused, setRefused] = useState<AppError | null>(null)
  if (today === null) return null
  const typeOf = (id: Leave['leave_type_id'] | null) => types.find((type) => type.id === id) ?? null
  const own = typeOf(opened.leave_type_id)
  const round = opened.batch_id !== null || isRotationLeave(own, groups)
  const offered = requestTypes(groups, types)
  const { start, end } = requestSpan(values)
  const changed = { leave_type_id: values.leave_type_id ?? opened.leave_type_id, start_date: start, end_date: end, reason: values.reason }
  const days = { start_date: start, end_date: end }
  const onlyDays = round || asks
  const issues = leaveEditIssues(opened, changed, typeOf(changed.leave_type_id))
  const shown = issues.find(({ code }) => code !== 'required' && code !== 'reason_required')
  const titleKey = asks ? 'leaves.requestChange' : round ? 'leaves.requestMove' : 'leaves.edit'
  const heading = [...(onlyDays ? [t(titleKey)] : []), ...(name === null ? [] : [t('request.for'), name])].join(WORD)
  return (
    <>
      <RequestSurface label={t(titleKey)} onClose={onClose}>
        <RequestSheet
          head={heading === '' ? null : <p className="flex h-bar min-w-none items-center truncate px-md text-input font-bold">{heading}</p>}
          values={values}
          onValues={(next) => {
            setRefused(null)
            setValues(next)
          }}
          types={onlyDays ? NO_ROWS : own === null || offered.some((type) => type.id === own.id) ? offered : [own, ...offered]}
          asksReason={!onlyDays}
          mayRepeat={false}
          opensDays={onlyDays}
          earliest={isBeforeDay(opened.start_date, today) ? opened.start_date : today}
          today={today}
          times={[{ start, end }]}
          until={NO_UNTIL}
          note={shown !== undefined ? t(issueKey(shown.code)) : asks ? t('leaves.changeWaits') : actions.returnsToPending(changed) ? t('leaves.returnsToPending') : null}
          failure={refused}
          failureAction={refused?.code === 'stale_version' ? <Button onPress={onReload}>{t('common.reloadItem')}</Button> : null}
          ready={issues.length === 0 && (!asks || change.mayAsk(opened, days))}
          send={{
            label: t(asks ? 'leaves.submit' : 'request.save'),
            icon: asks ? <ArrowUp aria-hidden size={ICON} strokeWidth={2.4} /> : <Check aria-hidden size={ICON} strokeWidth={2.6} />,
            isPending: edit.isPending || change.isPending,
            onPress: () => {
              void gate.run(
                (acknowledged) => (asks ? change.ask(opened, days) : edit.run(opened, changed, acknowledged)),
                (result) => {
                  if (result.ok) onClose()
                  else setRefused(result.error)
                },
              )
            },
          }}
        />
      </RequestSurface>
      <RuleGateDialog gate={gate} isPending={edit.isPending} />
    </>
  )
}

/** The form on a leave as it is stored; opened again on it once someone else changed it. */
export function ChangeRequest({ id, asks = false, onClose }: { readonly id: Leave['id']; readonly asks?: boolean; readonly onClose: () => void }) {
  const [opened, setOpened] = useState(0)
  const session = useSession()
  const stored = useLeave(id)
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const soldiers = useSoldiersWithArchived()
  if (stored.status !== 'ready' || types.status === 'loading' || groups.status === 'loading' || soldiers.status === 'loading') return null
  const own = session.status === 'ready' && session.value.status === 'linked' && session.value.soldier_id === stored.value.soldier_id
  const soldier = soldiers.status === 'ready' ? soldiers.value.find((one) => one.id === stored.value.soldier_id) : undefined
  return (
    <Change
      key={opened}
      asks={asks}
      leave={stored.value}
      types={types.status === 'ready' ? types.value : NO_ROWS}
      groups={groups.status === 'ready' ? groups.value : NO_ROWS}
      name={own || soldier === undefined ? null : fullName(soldier)}
      onClose={onClose}
      onReload={() => {
        setOpened(opened + 1)
      }}
    />
  )
}
