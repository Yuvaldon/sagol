import { BOARD } from '@config'
import type { CalendarDate, LeaveStatus } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { coversDay, eventLanes, eventsBeyond, standsAs, type CalendarEvent, type EventLane, type MarkedDays, type RoundDay } from '@logic'
import { memo, type CSSProperties } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useLongPress } from '../../../../board/gestures'
import { numberInk } from '../../../../board/dayInk'
import { formatDate } from '../../../../patterns/dates'
import { OwnDay } from './OwnDays'
import { useOwn } from './ownShown'
import { KIND_KEYS } from '../../../../shell/me/roundLooks'

// The month of the pilot's two screens (D-536), as a phone's own calendar has it: what a request says is written in its days,
// with a stripe for where it stands, and becomes one thin line as the day rises. The days one is present have a ground of their own, over the whole of them on a
// soldier's own calendar and at rest over everyone's (D-592); a request is its own line alone, with nothing behind the number (D-538). The chosen day has a thin line around it.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const SEPARATOR = ', '
const WORD = ' '
const EDGE_PX = 2
/** A thin line keeps clear of the rounded ends of its days, unless it goes on past them. */
const CLEAR_PX = 5

type Line = CSSProperties & Readonly<Record<'--line', number>> & Readonly<Partial<Record<'--in-start' | '--in-end', string>>>
const share = (days: number, by: number) => `calc(${String((days * 100) / 7)}% + ${String(by)}px)`

const STRIPES: Readonly<Record<LeaveStatus, string>> = {
  pending: 'bg-state-waiting',
  approved: 'bg-state-settled',
  rejected: 'bg-status-rejected',
  cancelled: 'bg-divider-strong',
}
const STATUS_KEYS: Readonly<Record<LeaveStatus, I18nKey>> = {
  pending: 'board.waits',
  approved: 'leaves.badgeApproved',
  rejected: 'leaves.badgeRejected',
  cancelled: 'leaves.badgeCancelled',
}

export interface EventMonthProps {
  readonly weeks: readonly (readonly CalendarDate[])[]
  /** What each week writes, in the weeks' order. */
  readonly lanes: readonly (readonly EventLane[])[]
  /** The days of the soldier's round; NULL over everyone's calendar, where a day has no one place. */
  readonly days: ReadonlyMap<CalendarDate, RoundDay> | null
  readonly nameOf: (event: CalendarEvent) => string
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly chosen: CalendarDate | null
  /** The days marked for a request (D-560); while it has no end, a line around its first day says that it waits for one. */
  readonly range: MarkedDays | null
  /** How many lines a cell has room for, and whether each is two lines of words. */
  readonly lines: number
  readonly inWords: boolean
  readonly onDay: (day: CalendarDate) => void
  /** A day held: a range begins there. */
  readonly onHold: (day: CalendarDate) => void
}

interface ChipProps {
  readonly held: EventLane
  readonly name: string
  readonly inWords: boolean
  /** It comes, or goes, as the one calendar follows the other (D-592). */
  readonly moves?: 'in' | 'out' | undefined
  /** What goes keeps the size it was written in. */
  readonly kept?: CSSProperties | undefined
}

function Chip({ held, name, inWords, moves, kept }: ChipProps) {
  const status = standsAs(held.event.leave)
  const declined = status === 'rejected'
  const start = held.before ? 0 : EDGE_PX
  const end = held.after ? 0 : EDGE_PX
  const clear = (goesOn: boolean) => `${String(goesOn ? 0 : CLEAR_PX)}px`
  const line: Line = { '--line': held.lane, '--in-start': clear(held.before), '--in-end': clear(held.after) }
  return (
    <span
      aria-hidden
      data-moves={moves}
      data-event={status}
      className={`cal-pill cal-moves ${held.lane < BOARD.calendar.events.low ? 'cal-event' : 'cal-words'} pointer-events-none absolute overflow-hidden ${held.before ? '' : 'rounded-s-small'} ${held.after ? '' : 'rounded-e-small'}`}
      style={{ ...line, insetInlineStart: share(held.first, start), width: share(held.last - held.first + 1, -start - end), ...kept }}
    >
      <span className={`cal-event-ground bg-leave absolute inset-none flex items-center ps-cozy pe-2xs ${held.before ? '' : 'rounded-s-small'} ${held.after ? '' : 'rounded-e-small'} text-caption leading-tight font-medium ${declined ? 'text-text-muted' : 'text-text'}`}>
        <span className={`cal-words ${inWords ? 'cal-two-lines' : 'overflow-hidden whitespace-nowrap'}`}>{name}</span>
      </span>
      <span className={`cal-event-stripe absolute ${STRIPES[status]}`} />
    </span>
  )
}

function cellName(day: CalendarDate, today: CalendarDate, about: RoundDay | undefined, held: readonly EventLane[], nameOf: (event: CalendarEvent) => string): string {
  return [
    formatDate(day, 'full'),
    ...(day === today ? [t('board.todayTag')] : []),
    ...(about === undefined ? [] : [t(KIND_KEYS[about.kind])]),
    ...held.map(({ event }) => [nameOf(event), t(STATUS_KEYS[standsAs(event.leave)])].join(WORD)),
  ].join(SEPARATOR)
}

/** Where a name of the calendar that was left stands, whatever the one that came writes. */
function keptSize(lane: number, roomy: boolean): CSSProperties {
  const { topPx, stepPx, heightPx } = roomy ? BOARD.calendar.events.words : BOARD.calendar.events.name
  const rest = (px: number, now: string) => `calc(${now} + (${String(px)}px - (${now})) * var(--words, 1))`
  return { top: rest(topPx + lane * stepPx, `var(--pill-top) + ${String(lane)} * var(--pill-step)`), height: rest(heightPx, 'var(--pill)') }
}

interface WeekProps extends Omit<EventMonthProps, 'weeks' | 'lanes'> {
  readonly week: readonly CalendarDate[]
  readonly held: readonly EventLane[]
}

interface DayCellProps extends Pick<EventMonthProps, 'days' | 'nameOf' | 'month' | 'today' | 'chosen' | 'range' | 'lines' | 'onDay' | 'onHold'> {
  readonly day: CalendarDate
  /** The lines of its week, and its place there. */
  readonly held: readonly EventLane[]
  readonly index: number
}

function DayCell({ day, index, held, days, nameOf, month, today, chosen, range, lines, onDay, onHold }: DayCellProps) {
  const hold = useLongPress(() => {
    onHold(day)
  })
  const about = days?.get(day)
  const more = eventsBeyond(held, index, lines)
  const outside = day.slice(0, 7) !== month.slice(0, 7)
  const own = useOwn()
  const present = (about ?? own.days?.get(day))?.kind === 'present'
  const ink = outside && day !== today ? 'text-text-faint' : numberInk(day, today)
  const beyond: Line = { '--line': lines }
  const marked = day === chosen || coversDay(range, day)
  const waits = range !== null && range.to === null && range.from === day
  return (
    <AriaButton
      data-day={day}
      aria-pressed={marked}
      onPointerDownCapture={hold.onPointerDown}
      onPointerMove={hold.onPointerMove}
      onPointerUpCapture={hold.onPointerUp}
      onPointerCancel={hold.onPointerCancel}
      // The month took the finger for itself: it is a swipe.
      onPointerLeave={hold.onPointerCancel}
      onPress={() => {
        if (hold.consumed()) return
        onDay(day)
      }}
      className={`group relative flex min-w-none cursor-pointer flex-col items-center ${FOCUS}`}
    >
      <span className="sr-only">
        {cellName(
          day,
          today,
          about,
          held.filter((lane) => lane.first <= index && lane.last >= index),
          nameOf,
        )}
      </span>
      <span
        aria-hidden
        data-press-shape=""
        data-waits={waits ? '' : undefined}
        className={`absolute inset-x-hairline inset-y-hairline rounded-chip ${waits ? 'border-2 border-action-solid' : ''} ${outside ? '' : 'bg-board-cell group-data-pressed:bg-inner'}`}
      />
      {present ? (
        <span aria-hidden data-kind={about?.kind} className={`absolute inset-x-hairline inset-y-hairline overflow-hidden rounded-chip ${outside ? 'opacity-40' : ''}`}>
          <OwnDay rest={own.rest} open={own.open} rolls={own.left !== null} />
        </span>
      ) : null}
      {marked ? <span aria-hidden className="cal-picked absolute inset-x-hairline inset-y-hairline rounded-chip" /> : null}
      <span aria-hidden className={`cal-number relative inline-flex size-badge items-center justify-center rounded-full text-body tabular-nums ${ink}`}>
        {formatDate(day, 'day')}
      </span>
      {more === 0 ? null : (
        <span aria-hidden className="cal-more cal-words absolute text-caption text-text-muted tabular-nums" style={beyond}>
          {[t('board.morePrefix'), String(more)].join('')}
        </span>
      )}
    </AriaButton>
  )
}

const Week = memo(function Week({ week, held, lines, inWords, ...cell }: WeekProps) {
  const { left } = useOwn()
  const gone = left === null ? NO_LANES : eventLanes(left.events, week, { declined: left.declined })
  return (
    <div className="cal-week relative grid grid-cols-7">
      {week.map((day, index) => (
        <DayCell key={day} day={day} index={index} held={held} lines={lines} {...cell} />
      ))}
      {held
        .filter((lane) => lane.lane < lines)
        .map((lane) => (
          <Chip key={lane.event.leave.id} held={lane} name={cell.nameOf(lane.event)} inWords={inWords} moves={left === null ? undefined : 'in'} />
        ))}
      {gone
        .filter((lane) => lane.lane < BOARD.calendar.events.low)
        .map((lane) => (
          <Chip key={['gone', lane.event.leave.id].join()} held={lane} name={left?.nameOf(lane.event) ?? ''} inWords={left?.roomy === true} moves="out" kept={keptSize(lane.lane, left?.roomy === true)} />
        ))}
    </div>
  )
})

export function EventMonth({ weeks, lanes, ...week }: EventMonthProps) {
  return (
    <div role="group" aria-label={t('engines.calendarLabel')} className="cal-month mx-cozy overflow-hidden">
      <div className="cal-rise">
        {weeks.map((days, index) => (
          <Week key={days[0]} week={days} held={lanes[index] ?? NO_LANES} {...week} />
        ))}
      </div>
    </div>
  )
}

const NO_LANES: readonly EventLane[] = []
