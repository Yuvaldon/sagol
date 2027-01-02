import type { OwnRest } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  dayOfMonth,
  dayPressed,
  eventsOnDay,
  monthHolding,
  monthReach,
  monthSight,
  monthWeeks,
  opensRisen,
  reachWindow,
  steppedMonthDay,
  useBoardDay,
  useBoardJump,
  useOverlayLayer,
  useRowActions,
  useOwnRest,
  useSession,
  useSoldierCalendar,
  type DateWindow,
  type MarkedDays,
} from '@logic'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BoardEngine, Centered, type BoardFrame } from '../../../../board/BoardEngine'
import { DayTrack } from '../../../../board/day/DayTrack'
import { NoEvents } from '../../../../board/day/EventDay'
import { EventRows } from '../../../../board/day/EventRows'
import { eventText } from '../../../../board/day/eventText'
import { usePeopleDay } from '../../../../board/day/peopleDay'
import { useEscape } from '../../../../board/escape'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { YearJump } from '../../../../board/YearJump'
import { YearTitle } from '../../../../board/YearTitle'
import { FailureNotice, LoadingNotice } from '../../../../patterns/Notices'
import { useShellChrome } from '../../../../shell/chrome'
import { useSideBoard, useSideRail } from '../../../../shell/screens/sideBoard'
import { RequestsScope } from '../../../../shell/today/RequestsScope'
import { NONE, RESERVE, useMarking, useMonthLines, type CalendarProps } from './calendarParts'
import { useDaySheet } from './daySheet'
import { EventMonth } from './EventMonth'
import { MonthAbove } from './MonthAbove'
import { MonthBeside } from './MonthBeside'
import { useMonthTurn } from './monthTurn'
import { WeekdayLetters } from './PhoneMonth'
import { useSideTrack } from '../../../../patterns/sideTrack'
import type { Stop } from './place'
import { OwnDays, OwnRestChoice } from './OwnDays'
import type { Written } from './ownShown'
import { SideCalendar } from './SideCalendar'

// The calendar of the pilot's two screens (D-536): the whole month with what its requests say, the month over half a screen
// of the chosen day, and the day under its own week, in one vertical swipe, as a phone's own calendar has it. The same for one
// soldier, with the days they are present, and over everyone's, where the lower half also has the day's report. In the whole
// month a press chooses a day, and the capsule follows it; a press on the chosen day, or a swipe up, raises it (D-538). A day that is held begins a range, which the next press ends (D-560).

/** The month in sight, and the day that rises from it. */
function MonthAndDay({ events, days, nameOf, declined, month, today, chosen, onChoose, range, onRange, aside, full, dayOf, onDayBeside, onStill }: Omit<CalendarProps, 'onMonth' | 'visit'> & { readonly onStill: (still: boolean) => void }) {
  const [opens] = useState<Stop>(chosen === null ? 0 : 1)
  const [stop, setStop] = useState<Stop>(opens)
  const [weekPx, setWeekPx] = useState(0)
  const { weeks, lanes, roomy, lines } = useMonthLines({ events, days, declined, month }, () => weekPx)
  const { chooseDay } = useShellChrome()
  /** The chosen day was raised, or chosen only to be: back in the whole month it is let go. One chosen by a press there stays. */
  const passing = useRef(opens !== 0)
  // The day a request led to goes with the phone's back, which returns to the list (D-587); one lowered and raised again is the reader's.
  const jump = useBoardJump()
  const [led, setLed] = useState(jump !== null)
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
      else setLed(false)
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
  useOverlayLayer(risen && !led, lower)
  useEscape(risen, lower)
  useLayoutEffect(() => {
    onStill(!risen)
  }, [onStill, risen])
  const marking = useMarking({ range, onRange, onChoose })
  const onHold = useCallback(
    (day: CalendarDate) => {
      passing.current = false
      marking.hold(day)
    },
    [marking],
  )
  const onDay = useCallback(
    (day: CalendarDate) => {
      if (marking.ends(day)) return
      const at = sheet.stop()
      const { chooses, stop: to } = dayPressed(day, chosen, at)
      if (chooses) onChoose(day)
      if (to !== at) sheet.goTo(to)
    },
    [chosen, onChoose, marking, sheet],
  )
  const { bindRoot, bindReserve } = sheet
  const turn = useMonthTurn({ month, day: chosen, stop, onTurn: sheet.turn })
  return (
    <div ref={bindRoot} className="absolute inset-none overflow-hidden">
      <MonthAbove turn={turn} room={sheet.room} stand={stop} events={events} days={days} nameOf={nameOf} declined={declined} today={today}>
        <EventMonth weeks={weeks} lanes={lanes} days={days} nameOf={nameOf} month={month} today={today} chosen={chosen} range={range} lines={lines} inWords={roomy} onDay={onDay} onHold={onHold} />
      </MonthAbove>
      <section aria-label={t('board.dayPanel')} inert={stop === 0} className="cal-day absolute inset-x-none top-none z-2 flex flex-col bg-canvas">
        {chosen === null ? null : (
          <DayTrack day={chosen} sheet={sheet} stop={stop} aside={aside} full={full} dayOf={dayOf} onDay={onDayBeside} above={turn.above} />
        )}
      </section>
      <div ref={bindReserve} aria-hidden className={RESERVE} />
    </div>
  )
}

/** The weekday letters, and under them the months on one track (D-556): the one in sight, and, under a finger, the two beside it. */
function UprightCalendar(calendar: CalendarProps) {
  const { month, visit, onMonth, ...inSight } = calendar
  const still = useRef(true)
  const onStill = useCallback((now: boolean) => {
    still.current = now
  }, [])
  const track = useSideTrack({ rests: () => still.current, onStep: onMonth })
  const { bindTrack, bindReserve, room } = track
  const beside = (step: -1 | 1) => (room === null ? null : <MonthBeside {...calendar} step={step} month={steppedMonthDay(month, step, calendar.today)} chosen={null} room={room} stand={0} />)
  const week = useMemo(() => monthWeeks(month)[0], [month])
  return (
    <div className="flex h-full flex-col">
      <WeekdayLetters week={week ?? NONE} />
      <div ref={bindTrack} className="relative min-h-none flex-1 touch-none overflow-hidden select-none">
        <div className="side-track absolute inset-none">
          {beside(-1)}
          <MonthAndDay key={visit} {...inSight} month={month} onStill={onStill} />
          {beside(1)}
        </div>
        <div ref={bindReserve} aria-hidden className={RESERVE} />
      </div>
    </div>
  )
}

function Calendar(calendar: CalendarProps) {
  return useSideBoard() ? <SideCalendar {...calendar} /> : <UprightCalendar {...calendar} />
}

interface MonthState extends Pick<CalendarProps, 'visit' | 'month' | 'today' | 'chosen' | 'onChoose' | 'onDayBeside' | 'range' | 'onRange' | 'onMonth'> {
  /** Where the reader's own presence rests over everyone's calendar (D-592). */
  readonly rest: OwnRest
}

/** One soldier's calendar: the reader's own, or one they look at. */
function SoldierMonth({ soldierId, own, rest, ...state }: MonthState & { readonly soldierId: SoldierId | null; /** It is the reader's own. */ readonly own: boolean }) {
  const calendar = useSoldierCalendar(soldierId)
  const events = calendar.status === 'ready' ? calendar.value.events : NONE
  const leaves = useMemo(() => events.map((event) => event.leave), [events])
  const actionsOf = useRowActions(leaves)
  const written = useMemo((): Written => ({ events, nameOf: eventText, declined: true, roomy: true }), [events])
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
    <OwnDays days={null} rest={rest} open written={written} turns={own}>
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
    </OwnDays>
  )
}

/** The days of the reader's own round, as their own calendar has them; NULL with none. */
function useOwnPresence() {
  const session = useSession()
  const calendar = useSoldierCalendar(session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null)
  return calendar.status === 'ready' && calendar.value.days.size > 0 ? calendar.value.days : null
}

/** The choice of where it rests, for whoever has any. */
function OwnChoice({ rest, onRest }: { readonly rest: OwnRest; readonly onRest: (rest: OwnRest) => void }) {
  return useOwnPresence() === null ? null : <OwnRestChoice rest={rest} onRest={onRest} />
}

/** Everyone's calendar: whom the board's own conditions leave in sight. */
function PeopleMonth({ frame, rest, ...state }: MonthState & { readonly frame: BoardFrame }) {
  const { events, nameOf, aside, full, dayOf } = usePeopleDay(frame, state.month, state.today)
  const own = useOwnPresence()
  const written = useMemo((): Written => ({ events, nameOf, declined: false, roomy: false }), [events, nameOf])
  return (
    <OwnDays days={own} rest={rest} open={false} written={written} turns>
      <Calendar {...state} events={events} days={null} nameOf={nameOf} declined={false} aside={aside} full={full} dayOf={dayOf} />
    </OwnDays>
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
  const jump = useBoardJump()
  const [month, setMonth] = useState(jump?.start_date ?? named)
  const [chosen, setChosen] = useState<CalendarDate | null>(() => jump?.start_date ?? (opensRisen(named, today) ? named : null))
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
  const { returns } = useShellChrome()
  const [returned, setReturned] = useState(returns)
  if (returned !== returns) {
    setReturned(returns)
    setRange(null)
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
  /** Another month starts at rest. */
  const go = useCallback((to: CalendarDate) => {
    setYear(false)
    setChosen(null)
    setMonth(to)
    setVisits((held) => held + 1)
  }, [])
  // The day goes on over the end of its month as it stands, and the month above follows it (D-590).
  const onDayBeside = useCallback((to: CalendarDate) => {
    setRange(null)
    setChosen(to)
    setMonth((held) => monthHolding(held, to))
  }, [])
  const own = useOwnRest()
  const rail = useSideRail()
  const state: MonthState = {
    rest: own.rest,
    month,
    today,
    chosen,
    onChoose: setChosen,
    onDayBeside,
    range,
    onRange: setRange,
    onMonth: (step) => {
      go(steppedMonthDay(month, step, today))
    },
    visit: visits,
  }
  return (
    <PhoneBoardScreen
      today={today}
      month={month}
      plain={plain}
      options={soldierId === undefined ? <OwnChoice rest={own.rest} onRest={own.set} /> : undefined}
      sight={monthSight(month)}
      title={
        <YearTitle
          month={month}
          today={today}
          open={year}
          small={rail}
          onOpen={() => {
            setYear(!year)
          }}
        />
      }
      onToday={() => {
        // A month at rest with a day raised over it goes back to the month of today, at rest.
        setRange(null)
        go(today)
      }}
    >
      {year ? (
        <YearJump month={month} today={today} onMonth={go} />
      ) : (
        <RequestsScope>
          {soldierId !== undefined ? (
            <SoldierMonth soldierId={soldierId} own={plain} {...state} />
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
