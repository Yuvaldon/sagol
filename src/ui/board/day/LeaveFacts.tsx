import type { Leave, LeaveId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import type { RowAction, RowStep } from '@logic'
import { Button } from '../../primitives/Button'
import { ACTION_LABELS, ACTION_LOOKS } from './actionLabels'
import { dayText } from './dayText'
import { OwnNote } from './OwnNote'

// What an opened leave says and offers, the same in a row that opens in its place (D-517) and in the drawer of the gantt
// (D-521): its two dates, then its actions side by side.

function Fact({ labelKey, day }: { readonly labelKey: I18nKey; readonly day: string }) {
  return (
    <div className="flex min-w-none flex-1 flex-col">
      <dt className="text-small text-text-muted">{t(labelKey)}</dt>
      <dd className="text-heading font-bold tabular-nums">{dayText(day)}</dd>
    </div>
  )
}

/** The leave's two dates, or the one day it takes. */
export function LeaveFacts({ leave, today }: { readonly leave: Pick<Leave, 'start_date' | 'end_date'>; readonly today: string }) {
  return (
    <dl className="flex min-w-none flex-1 gap-lg">
      {leave.start_date === leave.end_date ? (
        <Fact labelKey="board.oneDay" day={leave.start_date} />
      ) : (
        <>
          <Fact labelKey={leave.start_date < today ? 'board.left' : 'board.leaves'} day={leave.start_date} />
          <Fact labelKey={leave.end_date < today ? 'board.returned' : 'board.returns'} day={leave.end_date} />
        </>
      )}
    </dl>
  )
}

interface LeaveActionsProps {
  readonly leaveId: LeaveId
  readonly actions: readonly RowAction[]
  readonly onAction: (action: RowStep) => void
}

/** What may be done, two to a line; one alone takes the line. The note to oneself is written in its own place (D-534). */
export function LeaveActions({ leaveId, actions, onAction }: LeaveActionsProps) {
  const steps = actions.filter((action) => action !== 'note')
  return (
    <>
      {steps.length === 0 ? null : (
        <div role="group" aria-label={t('leaves.actionsLabel')} className="grid grid-cols-2 gap-sm">
          {steps.map((action, index) => (
            <span key={action} className={`grid ${steps.length % 2 === 1 && index === steps.length - 1 ? 'col-span-2' : ''}`}>
              <Button
                variant={ACTION_LOOKS[action] ?? 'tile'}
                onPress={() => {
                  onAction(action)
                }}
              >
                {t(ACTION_LABELS[action])}
              </Button>
            </span>
          ))}
        </div>
      )}
      {actions.includes('note') ? <OwnNote id={leaveId} /> : null}
    </>
  )
}
