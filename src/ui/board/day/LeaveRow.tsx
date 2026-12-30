import type { Leave, LeaveStatus } from '@contracts'
import { t, type I18nKey } from '@i18n'
import type { RowAction } from '@logic'
import { Check, Clock } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { LeaveBadge } from '../../modules/leaves/LeaveMarks'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { Button, type ButtonProps } from '../../primitives/Button'
import { REQUEST_ATTRIBUTE, useRequestActions } from '../../shell/today/requestActions'
import { dayText } from './dayText'
import type { RowReason } from './reason'
import { useRowList, useUnfolded } from './openRow'

// A row of a leave or a request, one for every list of the app (D-517): who and why, and a clock at its end while it
// waits. A press opens it in its place, with its two dates and what may be done; with nothing to do, it is no control. A
// swipe to the right on a request uncovers the two answers (D-516). What a row offers is the logic's (`useRowActions`).

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const WORD = ' '
const SUB_ICON = 15
const CLOCK = 20
const STROKE = 2.1

const LABELS: Readonly<Record<RowAction, I18nKey>> = {
  approve: 'leaves.approve',
  approveMove: 'leaves.approveMove',
  keepDates: 'leaves.keepOriginal',
  decline: 'leaves.reject',
  edit: 'leaves.edit',
  askMove: 'leaves.requestMove',
  withdraw: 'leaves.cancel',
  cancel: 'board.cancelLeave',
}

const LOOKS: Readonly<Partial<Record<RowAction, ButtonProps['variant']>>> = { approve: 'tileSolid', approveMove: 'tileSolid' }

export interface LeaveRowProps {
  readonly leave: Leave
  readonly name: string
  readonly reason: RowReason | null
  /** What else the row says under the name: its dates, in a list with no day of its own. */
  readonly note?: string | null
  readonly today: string
  readonly actions: readonly RowAction[]
  /** Inside an event of several: a name alone, on the event's own ground. */
  readonly inside?: boolean
  /** In a list of requests, where what became of each is the question: an approved one too has its sign. */
  readonly answered?: boolean
}

function Fact({ labelKey, day }: { readonly labelKey: I18nKey; readonly day: string }) {
  return (
    <div className="flex min-w-none flex-1 flex-col">
      <dt className="text-small text-text-muted">{t(labelKey)}</dt>
      <dd className="text-heading font-bold tabular-nums">{dayText(day)}</dd>
    </div>
  )
}

/** The leave's two dates, or the one day it takes. */
function Facts({ leave, today }: { readonly leave: Leave; readonly today: string }) {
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

const END = 'shrink-0 text-text-muted'

/** The end of a row: a clock while it waits; on the boards an approved leave has no sign, and a refused one is not there. */
function End({ status, answered }: { readonly status: LeaveStatus; readonly answered: boolean }): ReactNode {
  if (status === 'pending') {
    return (
      <span className={`swipe-end ${END}`}>
        <Clock aria-hidden size={CLOCK} strokeWidth={STROKE} />
        <span className="sr-only">{t('board.waits')}</span>
      </span>
    )
  }
  if (!answered) return null
  if (status !== 'approved') return <LeaveBadge status={status} />
  return (
    <span className={END}>
      <Check aria-hidden size={CLOCK} strokeWidth={STROKE} />
      <span className="sr-only">{t('leaves.badgeApproved')}</span>
    </span>
  )
}

function Words({ leave, name, reason, note, inside, answered }: Pick<LeaveRowProps, 'leave' | 'name' | 'reason' | 'note' | 'inside' | 'answered'>): ReactNode {
  const sub = reason !== null || (note !== null && note !== undefined)
  return (
    <>
      <span className="flex min-w-none flex-1 flex-col">
        <span className="truncate text-heading font-semibold">{name}</span>
        {sub && inside !== true ? (
          <span className="flex min-w-none items-center gap-cozy text-small text-text-muted tabular-nums">
            {reason === null ? null : (
              <span className="flex min-w-none items-center gap-xs">
                {reason.Icon === null ? null : <reason.Icon aria-hidden size={SUB_ICON} strokeWidth={STROKE} className="shrink-0" />}
                <span className="truncate">{reason.text}</span>
              </span>
            )}
            {note === null || note === undefined ? null : <span className="shrink-0">{note}</span>}
          </span>
        ) : null}
      </span>
      <End status={leave.status} answered={answered === true} />
    </>
  )
}

export function LeaveRow({ leave, name, reason, note = null, today, actions, inside = false, answered = false }: LeaveRowProps) {
  const id = useId()
  const panel = useId()
  const list = useRowList()
  const { run } = useRequestActions()
  const box = useRef<HTMLDivElement>(null)
  const open = list.open === id && actions.length > 0
  const { shown, folding } = useUnfolded(open)
  const { gone } = list
  useEffect(
    () => () => {
      gone(id)
    },
    [gone, id],
  )
  const row = `flex w-full min-w-none items-center gap-md px-lg py-snug text-start ${inside ? 'min-h-touch' : 'min-h-action'}`
  const words = <Words leave={leave} name={name} reason={reason} note={note} inside={inside} answered={answered} />
  const ground = inside ? '' : 'rounded-card bg-surface'
  if (actions.length === 0) return <div className={`${row} ${ground}`}>{words}</div>
  const answer = (action: RowAction): SwipeAnswer => ({
    label: [t(LABELS[action]), name].join(WORD),
    onAnswer: () => {
      run(action, leave)
    },
  })
  const yes = actions.find((action) => action === 'approve' || action === 'approveMove')
  const no = actions.find((action) => action === 'decline')
  return (
    <div ref={box} className={shown ? ground : ''}>
      <SwipeRow
        // An open row is not swiped: its answers are in it.
        approve={open || yes === undefined ? null : answer(yes)}
        reject={open || no === undefined ? null : answer(no)}
        onOpen={() => {
          list.toggle(id, box.current)
        }}
        buttonProps={{ [REQUEST_ATTRIBUTE]: leave.id, 'aria-expanded': String(open), ...(shown ? { 'aria-controls': panel } : {}) }}
        on="page"
        className={`${row} cursor-pointer rounded-card data-pressed:bg-board-away ${FOCUS}`}
        layerClassName={ground}
      >
        {() => words}
      </SwipeRow>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <div className="flex flex-col gap-md px-lg pt-xs pb-lg">
              <Facts leave={leave} today={today} />
              <div role="group" aria-label={t('leaves.actionsLabel')} className="grid grid-cols-2 gap-sm">
                {actions.map((action, index) => (
                  <span key={action} className={`grid ${actions.length % 2 === 1 && index === actions.length - 1 ? 'col-span-2' : ''}`}>
                    <Button
                      variant={LOOKS[action] ?? 'tile'}
                      onPress={() => {
                        run(action, leave)
                      }}
                    >
                      {t(LABELS[action])}
                    </Button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
