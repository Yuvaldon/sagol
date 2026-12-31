import type { Leave, LeaveStatus } from '@contracts'
import { t } from '@i18n'
import { useGivenAnswers, type RowAction, type RowStep } from '@logic'
import { Check, Clock } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { LeaveBadge } from '../../modules/leaves/LeaveMarks'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { REQUEST_ATTRIBUTE, useRequestActions } from '../../shell/today/requestActions'
import { ACTION_LABELS } from './actionLabels'
import { AnsweredRow } from './AnsweredRow'
import { LeaveActions, LeaveFacts } from './LeaveFacts'
import type { RowReason } from './reason'
import { useRowList, useUnfolded } from './openRow'

// A row of a leave or a request, one for every list of the app (D-517): who and why, and a clock at its end while it
// waits. A press opens it in its place, with its two dates and what may be done; with nothing to do, it is no control. A
// swipe to the right on a request uncovers the two answers (D-516), and an answer shows in the row's own place while it can
// be taken back (D-529). What a row offers is the logic's (`useRowActions`).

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
  /** Under the line of its day, whose sign says what the row is (D-528): one that waits is an outline, with no clock of its own. */
  readonly onLine?: boolean
  /** The reader's own request on a page of their own (D-532): no card, and a line at its side says where it stands. */
  readonly beside?: boolean
  /** The row a link led to: it opens once by itself. */
  readonly named?: boolean
  /** Told once it has opened, for whoever may lead to it again. */
  readonly onLed?: () => void
}

/** Dashed while it waits, whole once approved, faint once it is not to be. */
const SIDE_LINES: Readonly<Record<LeaveStatus, string>> = {
  pending: 'side-line-waiting',
  approved: '',
  rejected: 'side-line-faint',
  cancelled: 'side-line-faint',
}

const END = 'shrink-0 text-text-muted'

/** The end of a row: a clock while it waits; on the boards an approved leave has no sign, and a refused one is not there. */
function End({ status, answered, onLine }: { readonly status: LeaveStatus; readonly answered: boolean; readonly onLine: boolean }): ReactNode {
  if (status === 'pending') {
    return (
      <span className={`swipe-end ${END}`}>
        {onLine ? null : <Clock aria-hidden size={CLOCK} strokeWidth={STROKE} />}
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

function Words({ leave, name, reason, note, inside, answered, onLine }: Pick<LeaveRowProps, 'leave' | 'name' | 'reason' | 'note' | 'inside' | 'answered' | 'onLine'>): ReactNode {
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
      <End status={leave.status} answered={answered === true} onLine={onLine === true} />
    </>
  )
}

export function LeaveRow({ leave, name, reason, note = null, today, actions, inside = false, answered = false, onLine = false, beside = false, named = false, onLed }: LeaveRowProps) {
  const id = useId()
  const panel = useId()
  const list = useRowList()
  const { run } = useRequestActions()
  const given = useGivenAnswers().get(leave.id)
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
    if (!named) led.current = false
    if (!named || led.current) return
    // What it offers may come a moment after the row itself.
    if (!offers) {
      unfolded(box.current)
      return
    }
    led.current = true
    if (!open) toggle(id, box.current)
    onLed?.()
  }, [named, offers, open, toggle, unfolded, onLed, id])
  const row = `flex w-full min-w-none items-center gap-md px-lg py-snug text-start ${inside ? 'min-h-touch' : 'min-h-action'}`
  const words = <Words leave={leave} name={name} reason={reason} note={note} inside={inside} answered={answered} onLine={onLine} />
  const ground = beside || inside ? '' : onLine && leave.status === 'pending' ? 'rounded-card asked-edge-inside' : 'rounded-card bg-surface'
  if (given !== undefined) return <AnsweredRow answer={given} name={name} />
  const line = beside ? `side-line ${SIDE_LINES[leave.status]}` : ''
  if (actions.length === 0) return <div ref={box} data-line={beside ? leave.status : undefined} className={`${row} ${ground} ${line}`}>{words}</div>
  const answer = (action: RowStep): SwipeAnswer => ({
    label: [t(ACTION_LABELS[action]), name].join(WORD),
    onAnswer: () => {
      run(action, leave, true)
    },
  })
  const yes = actions.find((action) => action === 'approve' || action === 'approveMove')
  const no = actions.find((action) => action === 'decline' || action === 'declineAsked')
  return (
    <div ref={box} data-line={beside ? leave.status : undefined} className={`${shown ? ground : ''} ${line}`}>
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
        // Open, the ground is around the row and what it opened to.
        layerClassName={shown ? '' : ground}
      >
        {() => words}
      </SwipeRow>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <div className="flex flex-col gap-md px-lg pt-xs pb-lg">
              {/* A row with no card has its days right above, by weekday and date. */}
              {beside ? null : <LeaveFacts leave={leave} today={today} />}
              <LeaveActions
                leaveId={leave.id}
                actions={actions}
                onAction={(action) => {
                  run(action, leave, true)
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
