import type { Leave, LeaveStatus } from '@contracts'
import { t } from '@i18n'
import type { RowAction } from '@logic'
import { Check, Clock } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { LeaveBadge } from '../../modules/leaves/LeaveMarks'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { REQUEST_ATTRIBUTE, useRequestActions } from '../../shell/today/requestActions'
import { ACTION_LABELS } from './actionLabels'
import { LeaveActions, LeaveFacts } from './LeaveFacts'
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
  /** The row a link led to: it opens once by itself. */
  readonly named?: boolean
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

export function LeaveRow({ leave, name, reason, note = null, today, actions, inside = false, answered = false, named = false }: LeaveRowProps) {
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
  const led = useRef(false)
  const { toggle, unfolded } = list
  const offers = actions.length > 0
  useEffect(() => {
    if (!named || led.current) return
    // What it offers may come a moment after the row itself.
    if (!offers) {
      unfolded(box.current)
      return
    }
    led.current = true
    toggle(id, box.current)
  }, [named, offers, toggle, unfolded, id])
  const row = `flex w-full min-w-none items-center gap-md px-lg py-snug text-start ${inside ? 'min-h-touch' : 'min-h-action'}`
  const words = <Words leave={leave} name={name} reason={reason} note={note} inside={inside} answered={answered} />
  const ground = inside ? '' : 'rounded-card bg-surface'
  if (actions.length === 0) return <div ref={box} className={`${row} ${ground}`}>{words}</div>
  const answer = (action: RowAction): SwipeAnswer => ({
    label: [t(ACTION_LABELS[action]), name].join(WORD),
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
              <LeaveFacts leave={leave} today={today} />
              <LeaveActions
                actions={actions}
                onAction={(action) => {
                  run(action, leave)
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
