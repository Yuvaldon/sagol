import { BOARD, FEATURE_IDS, NEW_ENTITY, PANEL_IDS } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import {
  boardDays,
  calendarWeeks,
  cellRequests,
  dayLeaves,
  filterUnitOf,
  monthSpan,
  selectDay,
  selectionCovers,
  useBoardDay,
  useBoardWindow,
  useDateWindow,
  useFeature,
  useHeatRow,
  useLeaveCreation,
  useOverlayLayer,
  useRulesDay,
  useToday,
  usePanel,
  type BoardDay,
  type DaySelection,
} from '@logic'
import { CalendarRange, ChevronLeft } from 'lucide-react'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { BoardEngine, type BoardFrame } from '../../../board/BoardEngine'
import { BoardScreen, type BoardHeadProps } from '../../../board/BoardScreen'
import { useLongPress, useSwipe, type SwipeDirection } from '../../../board/gestures'
import { daysText } from '../../../board/labels'
import { RequestRow, RoundRow } from '../../../board/LeaveRows'
import { useScopeName } from '../../../board/scopeName'
import { useSheetIntent } from '../../../board/sheetIntent'
import { Fraction } from '../../../kit/Fraction'
import { Tray } from '../../../kit/Tray'
import { formatDate } from '../../../patterns/dates'
import { useIsDesktop } from '../../../patterns/media'
import { useShellChrome } from '../../../shell/chrome'
import { RequestsScope } from '../../../shell/today/RequestsScope'
import { UnitDrawer } from '../../../shell/today/UnitDrawer'
import { iconOf } from '../../../theme/icons'
import { useDaySplit } from './daySplit'
import { PhoneCalendarEngine } from './phone/PhoneCalendarEngine'

// The calendar (the handoff's board spec, §3 "Calendar — where the gaps are"; D-480, D-501): the month fills the
// height above the tab bar. A cell names its requests in the lines its height holds, at most three, the last line "+N"
// when more are away (D-497), and is soft amber when the day is below what a rule asks (§1.9, §1.10); the leave round,
// the regular state, is not drawn. As in Samsung Calendar (D-501), a tap selects a day and a tap on the selected day
// splits the screen: the month shrinks while the day's panel grows in below it, one motion of one number. With the split
// open a tap on another day moves the selection, and a tap on the selected day, a pull down on the panel, Escape or the
// back button close it, the month growing back. A day of another month moves the board there. Holding a day starts a
// range, which the tray offers as a new leave; "בחירת טווח" in the panel is the same without holding (D-458). A swipe
// across the month moves between months; the arrows by the title do the same by tap.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const SEPARATOR = ' · '
const WORD = ' '
const BAR_ICON = 12

function firstName(entry: { readonly soldier: { readonly first_name: string; readonly nickname: string | null } }): string {
  return entry.soldier.nickname ?? entry.soldier.first_name
}

/**
 * How many lines of a cell's height its requests may take: as many as fit under the day's number, at most
 * `BOARD.cellBars` (D-497). A line is a name or the "+N" count, one height for both; NULL until the cell is measured.
 */
function useFittingLines(): readonly [(element: HTMLElement | null) => void, number | null] {
  const [element, setElement] = useState<HTMLElement | null>(null)
  // The count is kept with the area it was measured in, so a new area (the split's bars, or the names) starts unmeasured.
  const [measured, setMeasured] = useState<{ readonly of: HTMLElement; readonly lines: number } | null>(null)
  const lineHeight = useRef(0)
  useLayoutEffect(() => {
    if (element === null) return undefined
    lineHeight.current = 0
    const measure = () => {
      const first = element.firstElementChild
      if (first instanceof HTMLElement && first.offsetHeight > 0) lineHeight.current = first.offsetHeight
      if (lineHeight.current === 0) return
      const gap = Number.parseFloat(getComputedStyle(element).rowGap) || 0
      const fit = Math.floor((element.clientHeight + gap) / (lineHeight.current + gap))
      const lines = Math.max(0, Math.min(BOARD.cellBars, fit))
      // The split resizes every cell on each frame of its motion: a cell renders again only when its count changes.
      setMeasured((current) => (current?.of === element && current.lines === lines ? current : { of: element, lines }))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [element])
  return [setElement, measured !== null && measured.of === element ? measured.lines : null]
}

/** A cell's requests in the lines it has: the names that fit, and in the last line "+N" for the rest (D-497). */
function Bars({ day, compact }: { readonly day: BoardDay; readonly compact: boolean }) {
  const [area, fitting] = useFittingLines()
  const requests = cellRequests(day)
  if (requests.length === 0) return null
  const lines = fitting ?? BOARD.cellBars
  if (compact) {
    // In the split a week is about a touch high: as many thin bars as fit under the number, with no count.
    return (
      <span key="bars" ref={area} aria-hidden className="flex min-h-none w-full min-w-none flex-1 flex-col gap-2xs overflow-hidden">
        {requests.slice(0, lines).map((entry) => (
          <span
            key={entry.leave.id}
            className={`h-xs w-full shrink-0 rounded-full ${entry.leave.status === 'pending' ? 'border border-status-pending-line bg-time-pending' : 'bg-time-approved'}`}
          />
        ))}
      </span>
    )
  }
  // Past the lines, the last one counts what is not named, so the count always has a line of its own in the cell.
  const named = requests.length <= lines ? requests : requests.slice(0, Math.max(0, lines - 1))
  const more = requests.length - named.length
  return (
    <span key="names" ref={area} aria-hidden className="flex min-h-none w-full min-w-none flex-1 flex-col gap-2xs overflow-hidden">
      {named.map((entry) => {
        const pending = entry.leave.status === 'pending'
        const Icon = iconOf(entry.leave.type?.icon_key ?? null)
        const look = pending ? 'border-status-pending-line bg-time-pending' : 'border-transparent bg-time-approved'
        return (
          <span key={entry.leave.id} className={`flex min-w-none shrink-0 items-center gap-2xs rounded-small border px-2xs text-caption text-time-label ${look}`}>
            {Icon === null ? null : <Icon size={BAR_ICON} className="shrink-0" />}
            <span className="truncate">{firstName(entry)}</span>
          </span>
        )
      })}
      {more > 0 && lines > 0 ? (
        <span className="flex shrink-0 items-center justify-center border border-transparent text-caption text-text-muted tabular-nums">
          {[t('board.morePrefix'), String(more)].join('')}
        </span>
      ) : null}
    </span>
  )
}

function dayName(day: BoardDay, today: CalendarDate, low: boolean): string {
  const present = day.total - day.away
  return [
    formatDate(day.day, 'full'),
    ...(day.day === today ? [t('board.todayTag')] : []),
    [String(present), t('kit.fractionOf'), String(day.total), t('board.present')].join(WORD),
    ...(low ? [t('kit.fractionLow')] : []),
    ...cellRequests(day).map((entry) => [entry.soldier.first_name, entry.soldier.last_name].join(WORD)),
  ].join(SEPARATOR)
}

interface MonthProps {
  readonly weeks: readonly (readonly (BoardDay | null)[])[]
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly selected: CalendarDate
  readonly range: DaySelection | null
  readonly low: ReadonlySet<CalendarDate>
  /** The split is open: the cells draw thin bars, and the selected one says it is expanded. */
  readonly compact: boolean
  /** The day panel's id, which the selected cell opens and closes. */
  readonly panelId: string
  readonly onDay: (day: CalendarDate) => void
  readonly onHold: (day: CalendarDate) => void
}

function Cell({ day, month, today, selected, range, low, compact, panelId, onDay, onHold }: Omit<MonthProps, 'weeks'> & { readonly day: BoardDay }) {
  const hold = useLongPress(() => {
    onHold(day.day)
  })
  const outside = startOfMonth(day.day) !== month
  const isToday = day.day === today
  const chosen = day.day === selected
  const ranged = selectionCovers(range, day.day)
  const below = low.has(day.day)
  const digits = isToday
    ? 'bg-action-solid font-bold text-on-action'
    : outside
      ? 'text-text-faint'
      : day.day < today
        ? 'text-past'
        : 'text-text'
  return (
    <AriaButton
      aria-pressed={chosen}
      // The selected day opens and closes the day's panel (D-501).
      {...(chosen ? { 'aria-expanded': compact, ...(compact ? { 'aria-controls': panelId } : {}) } : {})}
      onPointerDownCapture={hold.onPointerDown}
      onPointerMove={hold.onPointerMove}
      onPointerUpCapture={hold.onPointerUp}
      onPointerCancel={hold.onPointerCancel}
      onPress={() => {
        if (hold.consumed()) return
        onDay(day.day)
      }}
      className={`flex min-h-none min-w-none cursor-pointer select-none flex-col items-center gap-2xs overflow-hidden rounded-control px-2xs ${compact ? '' : 'pt-xs'} ${
        ranged ? 'bg-action-soft' : below ? 'bg-status-pending-cell' : ''
      } ${chosen ? 'ring-2 ring-action-solid ring-inset' : ''} ${FOCUS}`}
    >
      <span className="sr-only">{dayName(day, today, below)}</span>
      <span aria-hidden className={`inline-flex size-control shrink-0 items-center justify-center rounded-full text-body tabular-nums ${digits}`}>
        {formatDate(day.day, 'day')}
      </span>
      <Bars day={day} compact={compact} />
    </AriaButton>
  )
}

function Month({ weeks, ...cell }: MonthProps) {
  const header = weeks.find((week) => week.every((day) => day !== null)) ?? weeks[0] ?? []
  return (
    <>
      <div className="grid shrink-0 grid-cols-7 pb-xs">
        {header.map((day, index) =>
          day === null ? (
            // oxlint-disable-next-line react/no-array-index-key
            <span key={index} />
          ) : (
            <span key={day.day} className="text-center text-small font-bold text-text-muted">
              <span aria-hidden>{formatDate(day.day, 'weekdayNarrow')}</span>
              <span className="sr-only">{formatDate(day.day, 'weekdayLong')}</span>
            </span>
          ),
        )}
      </div>
      {/* The weeks share the month's height, which the split moves (D-501); each stays a touch high at least. */}
      <div data-weeks className="flex min-h-none flex-1 flex-col gap-2xs">
        {weeks.map((week, row) => (
          // A month's weeks never reorder, so their place is their key.
          // oxlint-disable-next-line react/no-array-index-key
          <div key={row} className="grid min-h-touch flex-1 grid-cols-7 gap-2xs">
            {week.map((day, column) =>
              day === null ? (
                // oxlint-disable-next-line react/no-array-index-key
                <span key={column} />
              ) : (
                <Cell key={day.day} day={day} {...cell} />
              ),
            )}
          </div>
        ))}
      </div>
    </>
  )
}

function DayList({ day, frame, counted }: { readonly day: CalendarDate; readonly frame: BoardFrame; readonly counted: readonly BoardDay[] }) {
  const leaves = useMemo(() => dayLeaves(counted, day), [counted, day])
  const empty = leaves.roundLeaving.length + leaves.roundHome.length + leaves.roundReturning.length + leaves.requests.length === 0
  if (empty) return <p className="py-lg text-center text-body text-text-muted">{t('board.dayNoLeaves')}</p>
  return (
    <ul className="flex flex-col rounded-card bg-surface px-lg py-xs">
      <RoundRow entries={leaves.roundLeaving} tag={t('board.leavingToday')} groupTag={t('board.leavingTodayMany')} frame={frame} counted={counted} />
      <RoundRow entries={leaves.roundHome} tag={null} groupTag={t('board.home')} frame={frame} counted={counted} />
      <RoundRow entries={leaves.roundReturning} tag={t('board.returningToday')} groupTag={t('board.returningTodayMany')} frame={frame} counted={counted} />
      {leaves.requests.map((request) => (
        <RequestRow
          key={request.entry.leave.id}
          entry={request.entry}
          tag={request.leaving ? t('board.leavingToday') : request.returning ? t('board.returningToday') : null}
          frame={frame}
          counted={counted}
        />
      ))}
    </ul>
  )
}

/**
 * The selected day under the month (D-501): not a drawer but the page itself, below a hairline, as Samsung Calendar
 * shows a day. Its header names the day, its fraction opens the unit's drawer on it (the day's full view), and its
 * leaves scroll in it. A finger on it pulls it closed (`useDaySplit`).
 */
function DayPanelContent({
  day,
  today,
  counted,
  low,
  onRange,
  frame,
}: {
  readonly day: CalendarDate
  readonly today: CalendarDate
  readonly counted: readonly BoardDay[]
  readonly low: boolean
  /** Starts a range on the day, without holding it; NULL where no leave can be asked here. */
  readonly onRange: (() => void) | null
  readonly frame: BoardFrame
}) {
  const heading = useId()
  const unitName = useScopeName()
  const rules = useRulesDay()
  const [drawer, setDrawer] = useState(false)
  const shown = counted.find((candidate) => candidate.day === day)
  const line = [formatDate(day, 'weekdayLong'), ...(day === today ? [t('board.todayTag')] : [])].join(SEPARATOR)
  return (
    // A new day fades in where the last one was.
    <div className="enter-fade flex min-h-none flex-1 flex-col">
      <header className="flex shrink-0 items-center justify-between gap-sm px-lg pt-md pb-md">
        <h3 id={heading} className="flex min-w-none items-center gap-sm">
          <span className="text-display font-bold tracking-tight tabular-nums">{formatDate(day, 'day')}</span>
          <span className="flex min-w-none flex-col">
            <span className="truncate text-heading font-bold">{line}</span>
            <span className="truncate text-body text-text-muted">{[t('board.inMonth'), formatDate(day, 'month')].join('')}</span>
          </span>
        </h3>
        <div className="flex shrink-0 items-center gap-2xs">
          {onRange === null ? null : (
            <AriaButton
              aria-label={t('board.pickRange')}
              onPress={onRange}
              className={`inline-flex size-touch cursor-pointer items-center justify-center rounded-full text-text-muted ${FOCUS}`}
            >
              <CalendarRange aria-hidden size={20} />
            </AriaButton>
          )}
          {shown === undefined ? null : (
            <AriaButton
              onPress={() => {
                setDrawer(true)
              }}
              className={`flex cursor-pointer items-center gap-2xs rounded-control ${FOCUS}`}
            >
              <span className="sr-only">{t('board.present')}</span>
              <Fraction value={shown.total - shown.away} of={shown.total} low={low} />
              <ChevronLeft aria-hidden size={18} className="text-text-muted" />
            </AriaButton>
          )}
        </div>
      </header>
      {low ? (
        // A day below a rule says which, and who is missing, in the rules of its day (D-141).
        <div className="shrink-0 px-lg pb-sm">
          <AriaButton
            onPress={() => {
              rules.openOn(day)
            }}
            className={`flex min-h-touch w-full cursor-pointer items-center justify-between gap-sm rounded-control bg-status-pending-bg px-md text-small font-semibold text-status-pending-text ${FOCUS}`}
          >
            {t('board.rulesBroken')}
            <ChevronLeft aria-hidden size={16} />
          </AriaButton>
        </div>
      ) : null}
      {/* The day's leaves scroll in the panel and are held by it, a reader's hidden text too (D-497). */}
      <div className="relative min-h-none flex-1 overflow-y-auto px-lg pb-page-end">
        <DayList day={day} frame={frame} counted={counted} />
      </div>
      {drawer ? (
        <UnitDrawer
          name={unitName}
          day={day}
          onClose={() => {
            setDrawer(false)
          }}
        />
      ) : null}
    </div>
  )
}

/** Escape closes the split from anywhere, unless what has the key took it first (a menu, a dialog, a side panel). */
function useEscape(open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) return undefined
    // On the window, so whatever handles the key on its way (the fan, a side panel, an overlay) stops it first.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, close])
}

function Calendar({ frame, onStep }: { readonly frame: BoardFrame; readonly onStep: (step: -1 | 1) => void }) {
  const { day, select } = useBoardDay()
  const panel = usePanel()
  const intent = useSheetIntent()
  const panelId = useId()
  // The split is open, and its panel holds the day while it is open or on its way closed.
  const [open, setOpen] = useState(() => intent.take() === 'open')
  const [live, setLive] = useState(open)
  const close = useCallback(() => {
    setOpen(false)
  }, [])
  const openSplit = () => {
    setLive(true)
    setOpen(true)
  }
  const root = useRef<HTMLDivElement>(null)
  const monthArea = useRef<HTMLDivElement>(null)
  const panelArea = useRef<HTMLElement>(null)
  const reserve = useRef<HTMLDivElement>(null)
  const [range, setRange] = useState<DaySelection | null>(null)
  const { model, window } = frame
  const counted = useMemo(() => boardDays(model), [model])
  const weeks = useMemo(() => calendarWeeks(counted), [counted])
  useDaySplit(
    { root, month: monthArea, panel: panelArea, reserve },
    {
      open,
      share: BOARD.daySplit,
      weeks: weeks.length,
      onClose: close,
      onRest: (rested) => {
        if (!rested) setLive(false)
      },
    },
  )
  // The back button and Escape close the split, as they close what else is open (D-337, D-501).
  useOverlayLayer(open, close)
  useEscape(open, close)
  const unit = filterUnitOf(frame.filter)
  const heat = useHeatRow(window, unit.kind === 'unit' ? unit.unitId : null)
  const low = useMemo(
    () => new Set(heat.status === 'ready' && heat.value !== null ? heat.value.filter((one) => one.broken > 0).map((one) => one.date) : []),
    [heat],
  )
  const soldiers = useMemo(() => model.items.flatMap((item) => (item.kind === 'soldier' ? [item.soldier] : [])), [model.items])
  const creation = useLeaveCreation(soldiers)
  const asks = creation.soldiers.length > 0
  const swipe = useSwipe((direction: SwipeDirection) => {
    // The month runs right to left: a finger moving right brings the next month in.
    if (direction === 'right') onStep(1)
    if (direction === 'left') onStep(-1)
  })
  const selected = day ?? model.today
  const month = startOfMonth(selected)
  const onDay = (next: CalendarDate) => {
    if (swipe.consumed()) return
    if (range !== null) {
      setRange(selectDay(range, next))
      return
    }
    if (startOfMonth(next) !== month || next !== selected) {
      select(next)
      return
    }
    if (open) close()
    else openSplit()
  }
  const days = range === null ? null : { start_date: range.start, end_date: range.end }
  // While days are picked, the tray stands in the tab bar's place.
  const { cover } = useShellChrome()
  const covering = range !== null
  useEffect(() => {
    cover(covering)
    return () => {
      cover(false)
    }
  }, [cover, covering])
  return (
    <div ref={root} className="relative flex h-full flex-col overflow-hidden">
      <div
        ref={monthArea}
        role="region"
        aria-label={t('engines.calendarLabel')}
        onPointerDownCapture={swipe.onPointerDown}
        onPointerUpCapture={swipe.onPointerUp}
        onPointerCancel={swipe.onPointerCancel}
        className="flex shrink-0 touch-none flex-col overflow-hidden px-sm pb-sm"
      >
        <Month
          weeks={weeks}
          month={month}
          today={model.today}
          selected={selected}
          range={range}
          low={low}
          compact={open}
          panelId={panelId}
          onDay={onDay}
          onHold={(held) => {
            if (!asks) return
            select(held)
            setRange({ start: held, end: held })
          }}
        />
      </div>
      <section
        ref={panelArea}
        id={panelId}
        aria-label={t('board.dayPanel')}
        // Closing, the panel is still seen leaving but no longer reached.
        inert={!open}
        // The page's own surface under a hairline, not a drawer over the month (D-501); a closed split draws nothing.
        className={`flex shrink-0 flex-col overflow-hidden ${live || open ? 'border-t border-divider-strong' : ''}`}
      >
        {live || open ? (
          <DayPanelContent
            key={selected}
            day={selected}
            today={model.today}
            counted={counted}
            low={low.has(selected)}
            onRange={
              asks
                ? () => {
                    setRange({ start: selected, end: selected })
                    close()
                  }
                : null
            }
            frame={frame}
          />
        ) : null}
      </section>
      {/* The tab bar's room: the month stops above it, the panel reaches under it. Measured, never seen. */}
      <div ref={reserve} aria-hidden className="pointer-events-none invisible absolute bottom-none h-above-bottom-bar" />
      {days === null ? null : (
        <div className="pointer-events-none absolute inset-x-lg bottom-lg z-5 flex justify-center">
          <Tray
            labelKey="board.rangeTray"
            action={[t('board.leaveForSoldiers'), daysText(days)].join(SEPARATOR)}
            onAction={() => {
              panel.open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft: days })
              setRange(null)
            }}
            clearKey="board.clearSelection"
            onClear={() => {
              setRange(null)
            }}
          />
        </div>
      )}
    </div>
  )
}

/** The calendar engine: on a phone the new board's (D-518), once this deploy shows it; the one of before otherwise. */
export function CalendarEngine() {
  const desktop = useIsDesktop()
  const today = useToday()
  const renewed = useFeature(FEATURE_IDS.phoneBoard)
  return !desktop && renewed && today !== null ? <PhoneCalendarEngine today={today} /> : <SplitCalendarEngine desktop={desktop} />
}

/** The month of the selected day, on every device (D-480). */
function SplitCalendarEngine({ desktop }: { readonly desktop: boolean }) {
  const board = useBoardWindow('calendar', !desktop)
  const { day, today } = useBoardDay()
  const { goToToday } = useDateWindow()
  const head: BoardHeadProps = {
    month: day,
    steps: { previousKey: 'board.previousMonth', nextKey: 'board.nextMonth', canStep: board.canStep, step: board.step },
    away: day !== null && day !== today,
    onToday: goToToday,
  }
  return (
    <BoardScreen head={head}>
      <RequestsScope>
        <BoardEngine window={board.window} today={today}>
          {(frame) => <Calendar frame={frame} onStep={board.step} />}
        </BoardEngine>
      </RequestsScope>
    </BoardScreen>
  )
}

/** The first day of a day's month. */
function startOfMonth(day: CalendarDate): CalendarDate {
  return monthSpan(day, 0).first
}
