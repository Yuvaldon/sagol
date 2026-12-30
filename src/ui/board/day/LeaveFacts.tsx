import type { Leave } from '@contracts'
import { t, type I18nKey } from '@i18n'
import type { RowAction } from '@logic'
import { Button } from '../../primitives/Button'
import { ACTION_LABELS, ACTION_LOOKS } from './actionLabels'
import { dayText } from './dayText'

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
    <dl className="flex gap-lg">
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

/** What may be done, two to a line; one alone takes the line. */
export function LeaveActions({ actions, onAction }: { readonly actions: readonly RowAction[]; readonly onAction: (action: RowAction) => void }) {
  if (actions.length === 0) return null
  return (
    <div role="group" aria-label={t('leaves.actionsLabel')} className="grid grid-cols-2 gap-sm">
      {actions.map((action, index) => (
        <span key={action} className={`grid ${actions.length % 2 === 1 && index === actions.length - 1 ? 'col-span-2' : ''}`}>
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
  )
}
