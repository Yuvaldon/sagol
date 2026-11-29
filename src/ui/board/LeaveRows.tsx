import type { Leave } from '@contracts'
import { t } from '@i18n'
import { fullName, impactOf, useApprovalCheck, useLeaveActions, type BoardDay, type BoardEntry } from '@logic'
import { ChevronDown } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { Badge } from '../kit/Badge'
import { formatDate } from '../patterns/dates'
import { SwipeRow } from '../patterns/SwipeRow'
import { REQUEST_ATTRIBUTE, useRequestActions } from '../shell/today/requestActions'
import type { BoardFrame } from './BoardEngine'
import { typeName } from './labels'

// The rows of a day on the board (the handoff's board spec, §1.15 and §3; D-480): a person's leave as their name and its
// type, "יוצא היום" or "חוזר היום" when that is so; the leave round's leaves of the day as one quiet row that opens to its
// names, or a plain row when it is one person. A pending request has an amber outline and is a swipe row (D-498): ✓ and
// ✕ for who may answer it, and the impact line while it is open when approving would break a rule. The row itself
// opens the leave card, which holds the same answers (D-458). A leave of the round has no quick ✕: its card decides
// between the move and the original dates (OI-394).

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const ROW = `flex min-h-touch w-full min-w-none cursor-pointer rounded-control text-start ${FOCUS}`
const WORD = ' '
const SEPARATOR = ' · '

/** Between the parts of a row's name, for readers: the eye has the layout. */
function Gap() {
  return <span className="sr-only">{SEPARATOR}</span>
}

/** The name always shows in full; what follows it gives way with "…" when the row narrows (D-498). */
function Line({ name, detail, pending, tag }: { readonly name: string; readonly detail: string; readonly pending: boolean; readonly tag: string | null }) {
  return (
    <span className="flex w-full min-w-none items-baseline gap-sm">
      <span className="flex min-w-none flex-1 items-baseline gap-sm">
        <span className="shrink-0 text-body font-semibold">{name}</span>
        {detail === '' ? null : (
          <>
            <Gap />
            <span className="min-w-none truncate text-small text-text-muted">{detail}</span>
          </>
        )}
        {pending ? (
          <span className="sr-only">
            {SEPARATOR}
            {t('leaves.badgePending')}
          </span>
        ) : null}
      </span>
      {tag === null ? null : (
        <>
          <Gap />
          <span className="min-w-none truncate text-small text-text-muted">{tag}</span>
        </>
      )}
    </span>
  )
}

/** The impact line of an open request (§1.9): the first day its approval would take below a rule, if any. */
function ImpactLine({ leave, counted, frame }: { readonly leave: Leave; readonly counted: readonly BoardDay[]; readonly frame: BoardFrame }) {
  const check = useApprovalCheck(leave)
  const impact = check.status === 'ready' ? impactOf(check.value, counted, frame.model.approved, leave.soldier_id) : null
  if (impact === null) return null
  return (
    <span role="status" className="block truncate text-small font-semibold text-status-pending-text tabular-nums">
      {[`${t('board.impactDay')} ${formatDate(impact.day, 'weekdayNarrow')}`, `${String(impact.present)}/${String(impact.total)}`].join(SEPARATOR)}
    </span>
  )
}

/** A pending request: a swipe row (D-498) with the squares its actor may use; with none, the row only opens it. */
function PendingRow({
  stored,
  name,
  round,
  counted,
  frame,
  children,
}: {
  readonly stored: Leave
  readonly name: string
  readonly round: boolean
  readonly counted: readonly BoardDay[]
  readonly frame: BoardFrame
  readonly children: (open: boolean) => ReactNode
}) {
  const may = useLeaveActions(stored)
  const actions = useRequestActions()
  return (
    <SwipeRow
      // Each square by its own permission (D-063). A leave of the round has no quick ✕ (D-481): its card decides.
      approve={
        may.approve
          ? {
              label: [t(round ? 'leaves.approveMove' : 'leaves.approve'), name].join(WORD),
              onAnswer: () => {
                actions.approve(stored)
              },
            }
          : null
      }
      reject={
        may.reject && stored.batch_id === null
          ? {
              label: [t('leaves.reject'), name].join(WORD),
              onAnswer: () => {
                actions.reject(stored)
              },
            }
          : null
      }
      onOpen={() => {
        frame.openLeave(stored.id)
      }}
      whenOpen={() => <ImpactLine leave={stored} counted={counted} frame={frame} />}
      buttonProps={{ [REQUEST_ATTRIBUTE]: stored.id }}
      className={`${ROW} flex-col justify-center px-sm`}
      // The amber outline is drawn inside the layer, so the row is as tall as a plain one.
      layerClassName="rounded-control bg-status-pending-cell ring-1 ring-status-pending-line ring-inset"
      rowClassName="-mx-sm rounded-control"
    >
      {children}
    </SwipeRow>
  )
}

export function RequestRow({
  entry,
  tag,
  frame,
  counted,
  inRound = false,
}: {
  readonly entry: BoardEntry
  readonly tag: string | null
  /** A name inside the round's open row: its line says the person's rank, the row above already says the round. */
  readonly inRound?: boolean
  readonly frame: BoardFrame
  /** The board's days, counted: what the impact line reads. */
  readonly counted: readonly BoardDay[]
}) {
  const name = fullName(entry.soldier)
  const stored = frame.stored.get(entry.leave.id)
  const pending = entry.leave.status === 'pending'
  // A leave of the round is named by the round, never by its batch (§1.15).
  const detail = inRound
    ? (entry.rank?.short_title ?? entry.rank?.title ?? '')
    : entry.leave.layer === 'round'
      ? t('board.round')
      : typeName(entry.leave)
  return (
    <li className="border-b border-divider-strong py-xs last:border-b-0">
      {pending && stored !== undefined ? (
        <PendingRow stored={stored} name={name} round={entry.leave.layer === 'round'} counted={counted} frame={frame}>
          {/* The squares take the place of "ממתינה" while the row is open. */}
          {(open) => <Line name={name} detail={detail} pending={!open} tag={tag} />}
        </PendingRow>
      ) : (
        <AriaButton
          onPress={() => {
            frame.openLeave(entry.leave.id)
          }}
          className={`${ROW} items-center ${pending ? '-mx-sm border border-status-pending-line bg-status-pending-cell px-sm' : ''}`}
        >
          <Line name={name} detail={detail} pending={pending} tag={tag} />
        </AriaButton>
      )}
    </li>
  )
}

/** The leave round's leaves of one day and one direction: one row that opens to its names; one person is a plain row. */
export function RoundRow({
  entries,
  tag,
  groupTag,
  frame,
  counted,
}: {
  readonly entries: readonly BoardEntry[]
  /** What each name says: "יוצא היום", "חוזר היום", or nothing. */
  readonly tag: string | null
  /** What the closed row says at its end, for several: "יוצאים היום", "בבית", "חוזרים היום". */
  readonly groupTag: string | null
  readonly frame: BoardFrame
  readonly counted: readonly BoardDay[]
}) {
  const [open, setOpen] = useState(false)
  const list = useId()
  const [only] = entries
  const waiting = entries.some((entry) => entry.leave.status === 'pending')
  if (only === undefined) return null
  if (entries.length === 1) return <RequestRow entry={only} tag={tag} frame={frame} counted={counted} />
  return (
    <li className="border-b border-divider-strong py-xs last:border-b-0">
      <AriaButton
        aria-expanded={open}
        aria-controls={list}
        onPress={() => {
          setOpen(!open)
        }}
        className={`flex min-h-touch w-full cursor-pointer items-center gap-sm rounded-control text-start ${FOCUS}`}
      >
        <span className="text-body font-bold">{t('board.round')}</span>
        <span className="text-small text-text-muted tabular-nums">{entries.length}</span>
        <ChevronDown aria-hidden size={18} className={`shrink-0 text-text-muted transition-transform duration-ui ease-standard ${open ? 'rotate-180' : ''}`} />
        <span className="flex-1" />
        {/* A leave of it that waits, as a move does, shows while the row is closed (D-481). */}
        {waiting ? <Badge tone="pending">{t('leaves.badgePending')}</Badge> : null}
        {groupTag === null ? null : <span className="shrink-0 text-small text-text-muted">{groupTag}</span>}
      </AriaButton>
      {open ? (
        <ul id={list} className="flex flex-col">
          {entries.map((entry) => (
            <RequestRow key={entry.leave.id} entry={entry} tag={tag} frame={frame} counted={counted} inRound />
          ))}
        </ul>
      ) : null}
    </li>
  )
}
