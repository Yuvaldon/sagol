import { type RowSize, BOARD } from '@config'
import type { CalendarDate, LeaveId } from '@contracts'
import { t } from '@i18n'
import { byPrecedence, dayRangeOf, fullName, isAwayOn, leaveRuns, rowPresence, type BoardItem, type BoardLeave, type BoardPress, type DaySign, type RoundMove } from '@logic'
import { Clock, type LucideIcon } from 'lucide-react'
import { memo, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { leaveLabel } from '../../../../board/labels'
import { iconOf } from '../../../../theme/icons'
import { rowOffText } from '../model'
import { bars, lanesOf, linesInSight, signEdges, type DaySpan, type Stretch } from '../../core/stretches'
import { DAY, NAMES } from './sight'

// A soldier's row on a phone's timeline (D-511, D-539): the name, and one purple bar for the days they are present. An
// ordinary turn at home is empty; an approved leave with a reason is a green capsule as high as the bar, in its place, with its
// type's icon, if it has one; what waits is a yellow capsule a little lower, so it stands inside the bar, with a clock. What shares a day with what the row already shows takes a line of its own below
// it (D-111), and the row is as high as the days at rest in sight ask for: a line that is theirs alone opens and closes
// with them (D-562). Every leave is a button on its days; the days between them start a new one. What a press does is the
// logic's (`boardPress`): here it is only asked.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
/** The icon's share of its pill, and the even air it keeps on every side: nearly all of it, for the pills are low. */
const ICON_SHARE = 0.84
const AIR_SHARE = 0.08
const ICON_STROKE = 2.3
/** How far an icon keeps from the names when its pill goes under them. */
const FROM_NAMES_PX = 14
/** How far a bar that goes on before the days in sight reaches under the names. */
const UNDER_NAMES_PX = 16
/** A finger rests this long before the days light under it: a scroll starts sooner. */
const TOUCH_MS = 70

function wide(days: number): string {
  return `calc(var(${DAY}) * ${String(days)})`
}

/** Where a stretch of days stands on the row. */
function across(from: number, to: number, before = 0): CSSProperties {
  return { insetInlineStart: `calc(var(${NAMES}) + ${wide(from)} - ${String(before)}px)`, width: `calc(${wide(to - from)} + ${String(before)}px)` }
}

function edges({ goesBefore, goesAfter }: Pick<Stretch, 'goesBefore' | 'goesAfter'>): string {
  return `${goesBefore ? '' : 'rounded-s-small'} ${goesAfter ? '' : 'rounded-e-small'}`
}

const PILLS: Readonly<Record<DaySign['kind'], string>> = {
  reason: 'bg-leave-solid text-text-muted',
  waiting: 'gantt-waits bg-leave-solid text-text-muted',
  given_back: 'bg-leave-solid',
  duty: 'text-text-muted',
}

/** What stands in a pill: a clock until the leave is approved, then its type's icon, if it has one (R2). */
function signIcon(sign: DaySign): LucideIcon | null {
  if (sign.kind === 'waiting') return Clock
  return sign.kind === 'given_back' ? null : iconOf(sign.leave.type?.icon_key ?? null)
}

/** The pill of a leave with a sign. Narrower than the bar's height it is a circle, and its icon goes down with it. */
function Pill({ sign, at, barPx, Icon }: { readonly sign: DaySign; readonly at: Stretch; /** The bar's height. */ readonly barPx: number; readonly Icon: LucideIcon | null }) {
  const height = sign.kind === 'duty' ? `min(${String(barPx)}px, ${wide(at.to - at.from)})` : `${String(barPx)}px`
  const icon = `calc(${height} * ${String(ICON_SHARE)})`
  return (
    <span
      aria-hidden
      data-sign={sign.kind}
      className={`pointer-events-none absolute top-1/2 z-1 flex -translate-y-1/2 items-center justify-center ${edges(at)} ${PILLS[sign.kind]}`}
      style={{ ...across(at.from, at.to), height, paddingInline: `calc(${height} * ${String(AIR_SHARE)})` }}
    >
      {sign.kind === 'duty' ? null : <span className={`leave-line ${sign.kind === 'reason' ? 'bg-state-settled' : 'bg-state-waiting'}`} />}
      {Icon === null || (at.to - at.from < 2 && sign.kind !== 'duty') ? null : (
        <Icon className="sticky shrink-0" strokeWidth={ICON_STROKE} style={{ width: icon, height: icon, insetInlineStart: `calc(var(${NAMES}) + ${String(FROM_NAMES_PX)}px)`, insetInlineEnd: 8 }} />
      )}
    </span>
  )
}

/** A leave on its days: the control that opens it, or that only marks the row. Its light is the exact days it covers. */
function LeaveButton({ leave, at, label, sought, onPress }: { readonly leave: BoardLeave; readonly at: DaySpan; readonly label: string; /** The board was opened on it (D-587): a line around its days. */ readonly sought: boolean; readonly onPress: () => void }) {
  return (
    <AriaButton
      aria-label={label}
      data-mark={leave.id}
      onPress={onPress}
      className={`group beside-names absolute inset-y-none z-1 cursor-pointer rounded-chip ${FOCUS}`}
      style={across(at.start, at.end + 1)}
    >
      <span aria-hidden data-press-shape="" className="absolute inset-x-none inset-y-2xs rounded-chip bg-board-touch opacity-0 transition-opacity duration-0 group-data-pressed:opacity-100 group-data-pressed:delay-75" />
      {sought ? <span aria-hidden data-sought="" className="absolute inset-x-none inset-y-2xs rounded-chip border-2 border-action-solid" /> : null}
    </AriaButton>
  )
}

export interface PhoneRowProps {
  readonly item: Extract<BoardItem, { kind: 'soldier' }>
  readonly name: string
  readonly days: readonly CalendarDate[]
  readonly today: CalendarDate
  readonly leaves: readonly BoardLeave[] | undefined
  readonly moves: ReadonlyMap<LeaveId, RoundMove>
  readonly size: RowSize
  /** The first and the last day in sight, by their place, as the board last rested. */
  readonly first: number
  readonly last: number
  readonly marked: boolean
  /** The leave of the row that the board was opened on; NULL with none. */
  readonly sought: LeaveId | null
  /** The marked day, by its place, where the row is marked too: the two meet there. */
  readonly crossed: number | null
  readonly onMark: () => void
  /** What a press on a day of the row starts, before it is done: a day that starts nothing does not light. */
  readonly pressOf: (day: CalendarDate, leave: BoardLeave | null) => BoardPress
  readonly onPress: (press: BoardPress) => void
}

/** The day under a finger on the row's free days. */
function dayUnder(event: { readonly clientX: number }, element: HTMLElement, count: number): number {
  const box = element.getBoundingClientRect()
  const rtl = getComputedStyle(element).direction === 'rtl'
  return Math.min(count - 1, Math.max(0, Math.floor(((rtl ? box.right - event.clientX : event.clientX - box.left) / box.width) * count)))
}

const NO_LEAVES: readonly BoardLeave[] = []

/** Spans by their first day, those that touch as one. */
function joined(spans: readonly DaySpan[]): DaySpan[] {
  const whole: DaySpan[] = []
  for (const span of spans.toSorted((one, other) => one.start - other.start)) {
    const before = whole.at(-1)
    if (before !== undefined && span.start <= before.end + 1) whole[whole.length - 1] = { start: before.start, end: Math.max(before.end, span.end) }
    else whole.push(span)
  }
  return whole
}

/** What a row draws, over all the days that are read. */
function useDrawnRow({ item, days, today, leaves = NO_LEAVES, moves }: Pick<PhoneRowProps, 'item' | 'days' | 'today' | 'leaves' | 'moves'>) {
  return useMemo(() => {
    const [opening] = days
    if (opening === undefined) return null
    const presence = rowPresence(leaves, moves)
    const spanOf = (dates: { readonly start_date: CalendarDate; readonly end_date: CalendarDate }): DaySpan => dayRangeOf(opening, dates)
    const inSight = (span: DaySpan) => span.end >= 0 && span.start < days.length
    const absences = presence.absences.map(spanOf)
    const signs = presence.signs.map((sign) => ({ sign, span: spanOf(sign) })).filter(({ span }) => inSight(span))
    const away = (span: DaySpan) => absences.some((absence) => absence.start <= span.end && absence.end >= span.start)
    const lanes = lanesOf(
      signs.map(({ span }) => span),
      // A duty stands on the bar, so on a day away it has no place on the row.
      (index) => signs[index] !== undefined && signs[index].sign.kind === 'duty' && away(signs[index].span),
    )
    const below = new Set(signs.flatMap(({ sign }, index) => ((lanes[index] ?? 0) > 0 ? [sign.leave.id] : [])))
    return {
      present: bars(joined([...absences, ...signs.filter(({ sign }, index) => lanes[index] === 0 && (sign.kind === 'waiting' || sign.kind === 'given_back')).map(({ span }) => span)]), item.inScope),
      pills: signs.map(({ sign, span }, index) => ({ sign, span, lane: lanes[index] ?? 0, at: signEdges(span, absences, days.length) })),
      // The leaves pressed on the row itself; one with a line of its own is pressed there. The last stands on top.
      onRow: byPrecedence(leaves.filter((leave) => !below.has(leave.id)))
        .toReversed()
        .flatMap((leave) => leaveRuns(leave).map((run) => ({ leave, span: spanOf(run) })))
        .filter(({ span }) => inSight(span)),
      awayToday: isAwayOn(presence, today),
    }
  }, [days, today, leaves, moves, item])
}

interface RowProps extends Omit<PhoneRowProps, 'leaves' | 'first' | 'last'> {
  readonly drawn: NonNullable<ReturnType<typeof useDrawnRow>>
  /** How many lines it has now. */
  readonly lines: number
}

const Row = memo(function Row({ item, name, days, moves, size, marked, sought, crossed, onMark, pressOf, onPress, drawn, lines }: RowProps) {
  const { rowPx, barPx } = BOARD.phone.rows[size]
  const [lit, setLit] = useState<number | null>(null)
  const light = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const dark = () => {
    clearTimeout(light.current)
    setLit(null)
  }
  const offText = rowOffText(item, days)
  const { awayToday } = drawn
  const startOf = (index: number): BoardPress => {
    const day = days[index]
    return day === undefined || item.inScope[index] !== true ? { kind: 'none' } : pressOf(day, null)
  }
  const freeDays = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      const index = dayUnder(event, event.currentTarget, days.length)
      if (startOf(index).kind === 'none') return
      clearTimeout(light.current)
      light.current = setTimeout(() => {
        setLit(index)
      }, TOUCH_MS)
    },
    onPointerUp: dark,
    onPointerCancel: dark,
    onPointerLeave: dark,
  }
  return (
    <div role="group" aria-label={fullName(item.soldier)} className="board-row relative" style={{ height: rowPx * lines }}>
      {marked ? <span aria-hidden data-marked-row className="absolute inset-none bg-board-mark" /> : null}
      <div className="absolute inset-x-none top-none" style={{ height: rowPx }}>
        {/* The days between the leaves: a press starts a new one. The keyboard and a reader have "+" for it. */}
        <span
          aria-hidden
          data-free-days
          {...freeDays}
          onClick={(event) => {
            onPress(startOf(dayUnder(event, event.currentTarget, days.length)))
          }}
          className="absolute inset-y-none z-1"
          style={across(0, days.length)}
        />
        {lit === null ? null : <span aria-hidden className="pointer-events-none absolute inset-y-2xs z-1 rounded-chip bg-board-touch" style={across(lit, lit + 1)} />}
        {drawn.present.map((bar) => (
          <span
            key={bar.from}
            aria-hidden
            data-present
            className={`pointer-events-none absolute top-1/2 z-1 -translate-y-1/2 bg-present ${edges(bar)}`}
            style={{ ...across(bar.from, bar.to, bar.goesBefore ? UNDER_NAMES_PX : 0), height: barPx }}
          />
        ))}
        {drawn.pills.map(({ sign, at, lane }) => (lane > 0 ? null : <Pill key={`${sign.leave.id}:${sign.start_date}`} sign={sign} at={at} barPx={barPx} Icon={signIcon(sign)} />))}
        {drawn.onRow.map(({ leave, span }) => (
          <LeaveButton
            key={`${leave.id}:${String(span.start)}`}
            leave={leave}
            at={span}
            sought={leave.id === sought}
            label={leaveLabel(leave, moves.get(leave.id))}
            onPress={() => {
              onPress(pressOf(leave.start_date, leave))
            }}
          />
        ))}
      </div>
      {crossed === null ? null : <span aria-hidden data-crossing className="board-crossing pointer-events-none absolute inset-y-none z-1" style={across(crossed, crossed + 1)} />}
      {drawn.pills.map(({ sign, span, at, lane }) =>
        lane === 0 ? null : (
          <div key={`${sign.leave.id}:${sign.start_date}`} className={`absolute inset-x-none transition-opacity duration-ui ${lane < lines ? '' : 'pointer-events-none opacity-0'}`} style={{ top: rowPx * lane, height: rowPx }}>
            <Pill sign={sign} at={at} barPx={barPx} Icon={signIcon(sign)} />
            <LeaveButton
              leave={sign.leave}
              at={span}
              sought={sign.leave.id === sought}
              label={leaveLabel(sign.leave, moves.get(sign.leave.id))}
              onPress={() => {
                onPress(pressOf(sign.start_date, sign.leave))
              }}
            />
          </div>
        ),
      )}
      {/* The name and the room around it are one target, the row's height, that only marks. */}
      <AriaButton
        aria-pressed={marked}
        onPress={onMark}
        className={`sticky start-none z-2 flex cursor-pointer items-center ps-lg text-start text-row ${awayToday ? 'text-text-muted' : 'font-semibold'} ${FOCUS}`}
        style={{ width: `var(${NAMES})`, height: rowPx }}
      >
        {marked ? <span aria-hidden className="absolute inset-none bg-board-mark" /> : null}
        <span aria-hidden data-row-name className="relative whitespace-nowrap">
          {name}
        </span>
        <span className="sr-only">{[fullName(item.soldier), ...(awayToday ? [t('timeline.awayToday')] : []), ...(offText === null ? [] : [offText])].join(', ')}</span>
      </AriaButton>
    </div>
  )
})

export const PhoneRow = memo(function PhoneRow({ leaves, first, last, ...row }: PhoneRowProps) {
  const drawn = useDrawnRow({ ...row, leaves })
  return drawn === null ? null : <Row {...row} drawn={drawn} lines={linesInSight(drawn.pills, { start: first, end: last })} />
})
