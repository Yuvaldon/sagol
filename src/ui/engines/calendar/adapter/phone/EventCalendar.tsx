import { MOTION } from '@config'
import type { CalendarDate, LeaveId, Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  boardPeople,
  calendarEvents,
  dayOfMonth,
  dayPressed,
  dayTurns,
  eventLanes,
  eventsOnDay,
  heldRange,
  pressedRange,
  monthReach,
  monthSight,
  monthWeeks,
  opensRisen,
  reachWindow,
  steppedMonthDay,
  useBoardDay,
  useLeaveTypeGroups,
  useLeaveTypes,
  useMonthsLeaves,
  useOverlayLayer,
  useRowActions,
  useSoldierCalendar,
  type BoardPerson,
  type CalendarEvent,
  type MarkedDays,
  type DateWindow,
  type RoundDay,
} from '@logic'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { BoardEngine, Centered, type BoardFrame } from '../../../../board/BoardEngine'
import { DayGroups, type RowSource } from '../../../../board/day/DayGroups'
import { EventRows } from '../../../../board/day/EventRows'
import { eventText } from '../../../../board/day/eventText'
import { ReportOfDay } from '../../../../board/day/ReportOfDay'
import { useEscape } from '../../../../board/escape'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { YearJump } from '../../../../board/YearJump'
import { YearTitle } from '../../../../board/YearTitle'
import { FailureNotice, LoadingNotice } from '../../../../patterns/Notices'
import { Segmented } from '../../../../primitives/Segmented'
import { useShellChrome } from '../../../../shell/chrome'
import { RequestsScope } from '../../../../shell/today/RequestsScope'
import { useDaySheet } from './daySheet'
import { EventDay, NoEvents } from './EventDay'
import { EventMonth } from './EventMonth'
import { WeekdayLetters } from './PhoneMonth'
import { useMonthTrack, type MonthRoom } from './monthTrack'
import { eventLinesOf, inWords, monthWeekPx, placed, placeVars, type Stop } from './place'

// The calendar of the pilot's two screens (D-536): the whole month with what its requests say, the month over half a screen
// of the chosen day, and the day under its own week, in one vertical swipe, as a phone's own calendar has it. The same for one
// soldier, with the days they are present, and over everyone's, where the lower half also has the day's report. In the whole
// month a press chooses a day, and the capsule follows it; a press on the chosen day, or a swipe up, raises it (D-538). A day that is held begins a range, which the next press ends (D-560).

const NONE: readonly never[] = []
/** What the floating bar keeps of the room. Measured, never seen. */
const RESERVE = 'pointer-events-none invisible absolute bottom-none h-above-bottom-bar'

interface CalendarProps {
  /** Another one starts the month anew, at rest. */
  readonly visit: string
  readonly events: readonly CalendarEvent[]
  /** NULL over everyone's calendar. */
  readonly days: ReadonlyMap<CalendarDate, RoundDay> | null
  readonly nameOf: (event: CalendarEvent) => string
  /** Whether a declined request is written in the month: on one's own calendar it is still news, on everyone's it is not. */
  readonly declined: boolean
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly chosen: CalendarDate | null
  readonly onChoose: (day: CalendarDate | null) => void
  /** The days marked for a request (D-560). */
  readonly range: MarkedDays | null
  readonly onRange: (range: MarkedDays | null) => void
  readonly onMonth: (step: -1 | 1) => void
  /** What stands across from the day's name, and what is on the day. */
  readonly aside?: ReactNode
  readonly dayOf: (day: CalendarDate) => ReactNode
}

/** What a month writes in its weeks, when one of them is `weekPx` high. */
function useMonthLines({ events, days, declined, month }: Pick<CalendarProps, 'events' | 'days' | 'declined' | 'month'>, weekPxOf: (weeks: number) => number) {
  const weeks = useMemo(() => monthWeeks(month), [month])
  const lanes = useMemo(() => weeks.map((week) => eventLanes(events, week, { declined })), [events, weeks, declined])
  const most = useMemo(() => Math.max(0, ...lanes.flatMap((week) => week.map((held) => held.lane + 1))), [lanes])
  const weekPx = weekPxOf(weeks.length)
  // One soldier's own words take two lines where there is room; the names of many take one each.
  const roomy = days !== null && inWords(weekPx, most)
  return { weeks, lanes, roomy, lines: roomy ? Math.max(1, most) : eventLinesOf(weekPx, most) }
}

const NOTHING_ON_PRESS = () => undefined

/** The month before or after, whole, as it comes in beside the one in sight (D-556). Seen only on its way: nothing in it is pressed or read. */
function MonthBeside({ step, room, ...calendar }: CalendarProps & { readonly step: -1 | 1; readonly room: MonthRoom }) {
  const { events, days, nameOf, declined, today } = calendar
  const month = steppedMonthDay(calendar.month, step, today)
  const frameOf = (weeks: number) => ({ ...room, weeks })
  const { weeks, lanes, roomy, lines } = useMonthLines({ events, days, declined, month }, (count) => monthWeekPx({ ...frameOf(count), writes: 'names' }))
  return (
    <div aria-hidden inert data-month-beside={step} className={`absolute inset-none ${step === 1 ? '-translate-x-full' : 'translate-x-full'}`} style={placeVars(placed(0, { ...frameOf(weeks.length), writes: roomy ? 'words' : 'names' }, 0)) as CSSProperties}>
      <EventMonth weeks={weeks} lanes={lanes} days={days} nameOf={nameOf} month={month} today={today} chosen={null} range={calendar.range} lines={lines} inWords={roomy} onDay={NOTHING_ON_PRESS} onHold={NOTHING_ON_PRESS} />
    </div>
  )
}

/** The month in sight, and the day that rises from it. */
function MonthAndDay({ events, days, nameOf, declined, month, today, chosen, onChoose, range, onRange, aside, dayOf, onStill }: Omit<CalendarProps, 'onMonth' | 'visit'> & { readonly onStill: (still: boolean) => void }) {
  const [opens] = useState<Stop>(chosen === null ? 0 : 1)
  const [stop, setStop] = useState<Stop>(opens)
  const [weekPx, setWeekPx] = useState(0)
  const { weeks, lanes, roomy, lines } = useMonthLines({ events, days, declined, month }, () => weekPx)
  const { chooseDay } = useShellChrome()
  /** The chosen day was raised, or chosen only to be: back in the whole month it is let go. One chosen by a press there stays. */
  const passing = useRef(opens !== 0)
  const sheet = useDaySheet(opens, {
    weeks: weeks.length,
    chosenWeek: chosen === null ? 0 : weeks.findIndex((week) => week.includes(chosen)),
    writes: roomy ? 'words' : 'names',
    onLift: () => {
      if (chosen !== null) return
      passing.current = true
      onChoose(dayOfMonth(month, today))
    },
    onStop: (next) => {
      if (next !== 0) passing.current = true
      setStop(next)
    },
    onRest: (rested) => {
      if (rested !== 0 || !passing.current) return
      passing.current = false
      onChoose(null)
    },
    onWeekPx: setWeekPx,
  })
  const risen = stop !== 0
  useEffect(() => {
    chooseDay(range?.from ?? chosen, range?.to)
    return () => {
      chooseDay(null)
    }
  }, [chooseDay, chosen, range])
  // The phone's back and Escape send the day back down, as they close whatever opened last (D-337).
  const lower = useCallback(() => {
    sheet.goTo(0)
  }, [sheet])
  useOverlayLayer(risen, lower)
  useEscape(risen, lower)
  useLayoutEffect(() => {
    onStill(!risen)
  }, [onStill, risen])
  const onHold = useCallback(
    (day: CalendarDate) => {
      passing.current = false
      onRange(heldRange(day))
      onChoose(day)
      // Where the phone can, a touch of it says that the day was taken.
      if ('vibrate' in navigator) navigator.vibrate(MOTION.touchMs)
    },
    [onChoose, onRange],
  )
  const onDay = useCallback(
    (day: CalendarDate) => {
      if (range !== null && range.to === null) {
        const marked = pressedRange(range, day)
        onRange(marked)
        onChoose(marked.from)
        return
      }
      if (range !== null) onRange(null)
      const at = sheet.stop()
      const { chooses, stop: to } = dayPressed(day, chosen, at)
      if (chooses) onChoose(day)
      if (to !== at) sheet.goTo(to)
    },
    [chosen, onChoose, range, onRange, sheet],
  )
  const { bindRoot, bindReserve } = sheet
  return (
    <div ref={bindRoot} className="absolute inset-none overflow-hidden">
      <EventMonth weeks={weeks} lanes={lanes} days={days} nameOf={nameOf} month={month} today={today} chosen={chosen} range={range} lines={lines} inWords={roomy} onDay={onDay} onHold={onHold} />
      <section aria-label={t('board.dayPanel')} inert={stop === 0} className="cal-day absolute inset-x-none top-none z-2 flex flex-col bg-canvas">
        {chosen === null ? null : (
          <EventDay key={chosen} day={chosen} sheet={sheet} stop={stop} aside={aside}>
            {dayOf(chosen)}
          </EventDay>
        )}
      </section>
      <div ref={bindReserve} aria-hidden className={RESERVE} />
    </div>
  )
}

/** The weekday letters, and under them the months on one track (D-556): the one in sight, and, under a finger, the two beside it. */
function Calendar(calendar: CalendarProps) {
  const { month, visit, onMonth, ...inSight } = calendar
  const still = useRef(true)
  const onStill = useCallback((now: boolean) => {
    still.current = now
  }, [])
  const track = useMonthTrack({ rests: () => still.current, onStep: onMonth })
  const { bindTrack, bindReserve, room } = track
  const week = useMemo(() => monthWeeks(month)[0], [month])
  return (
    <div className="flex h-full flex-col">
      <WeekdayLetters week={week ?? NONE} />
      <div ref={bindTrack} className="relative min-h-none flex-1 touch-none overflow-hidden select-none">
        <div className="month-track absolute inset-none">
          {room === null ? null : <MonthBeside {...calendar} step={-1} room={room} />}
          <MonthAndDay key={visit} {...inSight} month={month} onStill={onStill} />
          {room === null ? null : <MonthBeside {...calendar} step={1} room={room} />}
        </div>
        <div ref={bindReserve} aria-hidden className={RESERVE} />
      </div>
    </div>
  )
}

type MonthState = Pick<CalendarProps, 'visit' | 'month' | 'today' | 'chosen' | 'onChoose' | 'range' | 'onRange' | 'onMonth'>

/** One soldier's calendar: the reader's own, or one they look at. */
function SoldierMonth({ soldierId, ...state }: MonthState & { readonly soldierId: SoldierId | null }) {
  const calendar = useSoldierCalendar(soldierId)
  const events = calendar.status === 'ready' ? calendar.value.events : NONE
  const leaves = useMemo(() => events.map((event) => event.leave), [events])
  const actionsOf = useRowActions(leaves)
  if (calendar.status === 'loading') {
    return (
      <Centered>
        <LoadingNotice />
      </Centered>
    )
  }
  if (calendar.status === 'failed') {
    return (
      <Centered>
        <FailureNotice error={calendar.error} />
      </Centered>
    )
  }
  return (
    <Calendar
      {...state}
      events={events}
      days={calendar.value.days}
      nameOf={eventText}
      declined
      dayOf={(day) => {
        const told = eventsOnDay(events, day)
        return told.length === 0 ? <NoEvents /> : <EventRows events={told} today={state.today} actionsOf={actionsOf} soldierOf={null} />
      }}
    />
  )
}

type Shows = 'events' | 'report'
const SHOWS = [
  { id: 'events', label: 'screens.events' },
  { id: 'report', label: 'screens.report' },
] as const

interface DayOfAllProps {
  readonly day: CalendarDate
  readonly today: CalendarDate
  readonly events: readonly CalendarEvent[]
  readonly people: readonly BoardPerson[]
  readonly source: RowSource
  readonly soldierOf: (event: CalendarEvent) => Soldier | null
}

/** Everyone's day: the requests on it, and under them whose turn begins and ends. */
function DayOfAll({ day, today, events, people, source, soldierOf }: DayOfAllProps) {
  const requests = useMemo(() => eventsOnDay(events, day).filter((event) => event.request), [events, day])
  const turns = useMemo(() => dayTurns(people, day), [people, day])
  if (requests.length === 0 && turns.length === 0) return <NoEvents />
  return (
    <div className="flex flex-col gap-md">
      {requests.length === 0 ? null : <EventRows events={requests} today={today} actionsOf={source.actionsOf} soldierOf={soldierOf} />}
      {turns.length === 0 ? null : <DayGroups groups={turns} source={source} headingClass="sticky top-none z-2 bg-canvas" />}
    </div>
  )
}

/** Everyone's calendar: whom the board's own conditions leave in sight. */
function PeopleMonth({ frame, ...state }: MonthState & { readonly frame: BoardFrame }) {
  const { model, stored } = frame
  const people = useMemo(() => boardPeople(model), [model])
  const soldiers = useMemo(() => new Map(people.map(({ item }) => [item.soldier.id, item.soldier])), [people])
  const leaves = useMonthsLeaves(state.month, state.today)
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const events = useMemo(
    () =>
      types.status === 'ready' && groups.status === 'ready'
        ? calendarEvents(
            leaves.filter((leave) => soldiers.has(leave.soldier_id)),
            types.value,
            groups.value,
          )
        : NONE,
    [leaves, types, groups, soldiers],
  )
  const inSight = useMemo(() => {
    const all = new Map([...events.map((event) => event.leave), ...stored.values()].map((leave) => [leave.id, leave]))
    return [...all.values()]
  }, [events, stored])
  const actionsOf = useRowActions(inSight)
  const { today } = state
  const source = useMemo((): RowSource => ({ today, stored, actionsOf: (id: LeaveId) => actionsOf(id) }), [today, stored, actionsOf])
  const soldierOf = useCallback((event: CalendarEvent) => soldiers.get(event.leave.soldier_id) ?? null, [soldiers])
  const nameOf = useCallback(
    (event: CalendarEvent) => {
      const soldier = soldiers.get(event.leave.soldier_id)
      return soldier === undefined ? '' : (soldier.nickname ?? soldier.first_name)
    },
    [soldiers],
  )
  const [shows, setShows] = useState<Shows>('events')
  return (
    <Calendar
      {...state}
      events={events}
      days={null}
      nameOf={nameOf}
      declined={false}
      aside={<Segmented<Shows> labelKey="screens.shows" options={SHOWS} value={shows} onChange={setShows} />}
      dayOf={(day) =>
        shows === 'report' ? <ReportOfDay day={day} /> : <DayOfAll day={day} today={today} events={events} people={people} source={source} soldierOf={soldierOf} />
      }
    />
  )
}

export interface EventCalendarProps {
  readonly today: CalendarDate
  /** One soldier's calendar; absent for everyone's. NULL while the reader's own soldier is not known. */
  readonly soldierId?: SoldierId | null
  /** Whether the head has the options of a board. */
  readonly plain: boolean
}

export function EventCalendar({ today, soldierId, plain }: EventCalendarProps) {
  const { day, select } = useBoardDay()
  const named = day ?? today
  const [month, setMonth] = useState(named)
  const [chosen, setChosen] = useState<CalendarDate | null>(() => (opensRisen(named, today) ? named : null))
  const [range, setRange] = useState<MarkedDays | null>(null)
  const [year, setYear] = useState(false)
  const window = useMemo((): DateWindow => reachWindow(monthReach(month), today), [month, today])

  // The board's day follows what is in sight, so another view opens there: the chosen day, or the month's own.
  const left = chosen ?? dayOfMonth(month, today)
  // A day named from outside (a press on the tab, a link, the way back in the history) opens as it would the first time.
  const [held, setHeld] = useState(named)
  const [visits, setVisits] = useState(0)
  if (held !== named) {
    setHeld(named)
    if (named !== left) {
      setMonth(named)
      setChosen(opensRisen(named, today) ? named : null)
      setYear(false)
      setVisits(visits + 1)
    }
  }
  const latest = useRef({ named, select })
  useEffect(() => {
    latest.current = { named, select }
  })
  useEffect(() => {
    if (latest.current.named !== left) latest.current.select(left)
  }, [left])

  const closeYear = useCallback(() => {
    setYear(false)
  }, [])
  useOverlayLayer(year, closeYear)
  useEscape(year, closeYear)
  const unmark = useCallback(() => {
    setRange(null)
  }, [])
  useOverlayLayer(range !== null, unmark)
  useEscape(range !== null, unmark)
  const go = useCallback((to: CalendarDate) => {
    setYear(false)
    setChosen(null)
    setMonth(to)
  }, [])
  const state: MonthState = {
    month,
    today,
    chosen,
    onChoose: setChosen,
    range,
    onRange: setRange,
    onMonth: (step) => {
      go(steppedMonthDay(month, step, today))
    },
    visit: `${month.slice(0, 7)}:${String(visits)}`,
  }
  return (
    <PhoneBoardScreen
      today={today}
      month={month}
      plain={plain}
      sight={monthSight(month)}
      title={
        <YearTitle
          month={month}
          today={today}
          open={year}
          onOpen={() => {
            setYear(!year)
          }}
        />
      }
      onToday={() => {
        // A month at rest with a day raised over it goes back to the month of today, at rest.
        setVisits(visits + 1)
        setRange(null)
        go(today)
      }}
    >
      {year ? (
        <YearJump month={month} today={today} onMonth={go} />
      ) : (
        <RequestsScope>
          {soldierId !== undefined ? (
            <SoldierMonth soldierId={soldierId} {...state} />
          ) : (
            <BoardEngine window={window} today={today} keepLast>
              {(frame) => <PeopleMonth frame={frame} {...state} />}
            </BoardEngine>
          )}
        </RequestsScope>
      )}
    </PhoneBoardScreen>
  )
}
