import type { Leave, LeaveStatus } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { standsAs, useBoardJump, useGivenAnswers, useWaitsToBeSent, type RowAction, type RowStep } from '@logic'
import { CalendarSearch, Check, Clock, CloudOff, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { useScreens } from '../../shell/screens/screens'
import { askedDaysText } from '../../modules/leaves/leaveText'
import { CapsuleButton } from '../../shell/manage/CapsuleButton'
import { REQUEST_ATTRIBUTE, useRequestActions } from '../../shell/today/requestActions'
import { ACTION_LABELS } from './actionLabels'
import { AnsweredRow } from './AnsweredRow'
import { LeaveActions, LeaveFacts } from './LeaveFacts'
import type { RowReason } from './reason'
import { useRowList, useUnfolded } from './openRow'
import { SOUGHT_ATTRIBUTE } from './sought'

// A row of a leave or a request, one for every list of the app (D-517, D-537): who and why, and where it stands, which is a
// stripe at its start and a sign at its end, yellow while it waits, green once settled and red when declined. A press opens it in its place, with its two dates and what may be done; with nothing to do, it is no control. A
// swipe to the right on a request uncovers the two answers (D-516), and an answer shows in the row's own place while it can
// be taken back (D-529). What a row offers is the logic's (`useRowActions`).

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const WORD = ' '
const SEPARATOR = ', '
const SUB_ICON = 15
const SIGN = 20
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
  /** The reader's own request on a page of their own (D-532): no card, and a line at its side says where it stands. */
  readonly beside?: boolean
  /** An event of a day (D-536, D-537): no card, a stripe beside the words and the sign across from it. */
  readonly told?: boolean
  /** Opens the board on it, from a list of requests (D-587): a sign beside its days, once it is open. */
  readonly onBoard?: ((row: HTMLElement) => void) | undefined
  /** The row a link led to: it opens once by itself. */
  readonly named?: boolean
  /** Told once it has opened, for whoever may lead to it again. */
  readonly onLed?: () => void
}

/** The same colors, for a line at the side of a whole row. */
const SIDE_LINES: Readonly<Record<LeaveStatus, string>> = {
  pending: 'side-line-waiting',
  approved: 'side-line-approved',
  rejected: 'side-line-rejected',
  cancelled: 'side-line-faint',
}

/** Where a leave stands: yellow, green, red, each with its sign, so the color is never alone (D-537). */
const STANDS: Readonly<Record<LeaveStatus, { readonly Icon: LucideIcon; readonly labelKey: I18nKey; readonly stripe: string; readonly sign: string }>> = {
  pending: { Icon: Clock, labelKey: 'board.waits', stripe: 'bg-status-pending', sign: 'text-status-pending-text' },
  approved: { Icon: Check, labelKey: 'leaves.badgeApproved', stripe: 'bg-status-approved', sign: 'text-status-approved' },
  rejected: { Icon: X, labelKey: 'leaves.badgeRejected', stripe: 'bg-status-rejected', sign: 'text-status-rejected' },
  cancelled: { Icon: X, labelKey: 'leaves.badgeCancelled', stripe: 'bg-divider-strong', sign: 'text-text-muted' },
}

/**
 * The end of a row: its sign. Where the list is not about answers, a leave that was approved needs none. What was done with no
 * connection and waits to be sent has a quiet sign of its own (D-579).
 */
function End({ status, shown, unsent }: { readonly status: LeaveStatus; readonly shown: boolean; readonly unsent: boolean }): ReactNode {
  if (unsent) {
    return (
      <span data-unsent className="swipe-end shrink-0 text-text-muted">
        <CloudOff aria-hidden size={SIGN} strokeWidth={STROKE} />
        <span className="sr-only">{[t(STANDS[status].labelKey), t('offline.waits')].join(SEPARATOR)}</span>
      </span>
    )
  }
  if (status !== 'pending' && !shown) return null
  const { Icon, labelKey, sign } = STANDS[status]
  return (
    <span className={`swipe-end shrink-0 ${sign}`}>
      <Icon aria-hidden size={SIGN} strokeWidth={STROKE} />
      <span className="sr-only">{t(labelKey)}</span>
    </span>
  )
}

type WordsProps = Pick<LeaveRowProps, 'leave' | 'name' | 'reason' | 'note' | 'inside' | 'answered' | 'told'> & { readonly unsent: boolean }

function Words({ leave, name, reason, note, inside, answered, told, unsent }: WordsProps): ReactNode {
  // In the pilot's two screens the headings carry the weight, and the names are plain (D-536).
  const weight = useScreens() === null ? 'font-semibold' : 'font-normal'
  // What was declined is there to be read and not to stand out.
  const stands = standsAs(leave)
  const asked = askedDaysText(leave)
  const faded = told === true && leave.status === 'rejected'
  const sub = reason !== null || (note !== null && note !== undefined)
  return (
    <>
      {told === true ? <span aria-hidden data-stripe={stands} className={`h-2xl w-xs shrink-0 rounded-full ${STANDS[stands].stripe}`} /> : null}
      <span className="flex min-w-none flex-1 flex-col">
        <span className={`truncate text-heading ${weight} ${faded ? 'text-text-muted' : ''}`}>{name}</span>
        {sub && inside !== true ? (
          <span className="flex min-w-none items-center text-small text-text-muted tabular-nums">
            {/* While the row gives its end to the two answers its days stay whole, and what for gives its room. */}
            {reason === null ? null : (
              <span className={`flex min-w-none items-center gap-xs ${note === null || note === undefined ? '' : 'swipe-gives swipe-gap'}`}>
                {reason.Icon === null ? null : <reason.Icon aria-hidden size={SUB_ICON} strokeWidth={STROKE} className="shrink-0" />}
                <span className="truncate">{reason.text}</span>
              </span>
            )}
            {note === null || note === undefined ? null : <span className="shrink-0">{note}</span>}
          </span>
        ) : null}
        {unsent && inside !== true ? <span className="truncate text-small text-text-muted">{t('offline.later')}</span> : null}
        {asked === null || inside === true ? null : <span className="truncate text-small text-status-pending-text tabular-nums">{asked}</span>}
      </span>
      <End status={stands} shown={told === true || answered === true} unsent={unsent} />
    </>
  )
}

export function LeaveRow({ leave, name, reason, note = null, today, actions, inside = false, answered = false, beside = false, told = false, onBoard, named = false, onLed }: LeaveRowProps) {
  const id = useId()
  const panel = useId()
  const list = useRowList()
  const { run } = useRequestActions()
  const given = useGivenAnswers().get(leave.id)
  const unsent = useWaitsToBeSent()(leave.id)
  const box = useRef<HTMLDivElement>(null)
  // The one the board was opened on has the quiet ground of a marked row.
  const sought = useBoardJump()?.leave_id === leave.id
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
  const row = `flex w-full min-w-none items-center gap-md ${told ? 'px-sm' : 'px-lg'} py-snug text-start ${inside ? 'min-h-touch' : 'min-h-action'}`
  const words = <Words leave={leave} name={name} reason={reason} note={note} inside={inside} answered={answered} told={told} unsent={unsent} />
  const ground = sought ? 'rounded-card bg-board-mark' : beside || inside || told ? '' : 'rounded-card bg-surface'
  const marked = sought ? { [SOUGHT_ATTRIBUTE]: '' } : {}
  if (given !== undefined) return <AnsweredRow answer={given} name={name} />
  const line = beside ? `side-line ${SIDE_LINES[standsAs(leave)]}` : ''
  if (actions.length === 0) return <div ref={box} {...marked} data-line={beside ? standsAs(leave) : undefined} className={`${row} ${ground} ${line}`}>{words}</div>
  const answer = (action: RowStep): SwipeAnswer => ({
    label: [t(ACTION_LABELS[action]), name].join(WORD),
    onAnswer: () => {
      run(action, leave, true)
    },
  })
  const yes = actions.find((action) => action === 'approve' || action === 'approveMove' || action === 'approveChange')
  const no = actions.find((action) => action === 'decline' || action === 'declineAsked' || action === 'declineChange')
  return (
    <div ref={box} {...marked} data-line={beside ? standsAs(leave) : undefined} className={`${shown ? ground : ''} ${line}`}>
      <SwipeRow
        // An open row is not swiped: its answers are in it.
        approve={open || yes === undefined ? null : answer(yes)}
        reject={open || no === undefined ? null : answer(no)}
        onOpen={() => {
          list.toggle(id, box.current)
        }}
        buttonProps={{ [REQUEST_ATTRIBUTE]: leave.id, 'aria-expanded': String(open), ...(shown ? { 'aria-controls': panel } : {}) }}
        on="page"
        className={`${row} cursor-pointer press-ground rounded-card ${FOCUS}`}
        // Open, the ground is around the row and what it opened to.
        layerClassName={shown ? '' : ground}
      >
        {() => words}
      </SwipeRow>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <div className={`flex flex-col gap-md pt-xs pb-lg ${told ? 'px-sm' : 'px-lg'}`}>
              {/* A row with no card has its days right above, by weekday and date. */}
              {beside ? null : (
                <div className="flex items-start justify-between gap-sm">
                  <LeaveFacts leave={leave} today={today} />
                  {onBoard === undefined ? null : (
                    // Under the row's own sign.
                    <span className="-me-md">
                      <CapsuleButton
                        labelKey="screens.viewOnBoard"
                        onPress={() => {
                          if (box.current !== null) onBoard(box.current)
                        }}
                      >
                        <CalendarSearch aria-hidden size={SIGN} className="text-text-muted" />
                      </CapsuleButton>
                    </span>
                  )}
                </div>
              )}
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
