import { NEW_ENTITY, PANEL_IDS } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import { boardPeople, dayOfMonth, monthReach, monthSight, monthWeeks, opensRisen, reachWindow, startsLeave, steppedMonthDay, useBoardDay, useLeaveCreation, useOverlayLayer, usePanel, useRowActions } from '@logic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BoardEngine, type BoardFrame } from '../../../../board/BoardEngine'
import { useEscape } from '../../../../board/escape'
import type { RowSource } from '../../../../board/day/DayGroups'
import { useSwipe } from '../../../../board/gestures'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { YearJump } from '../../../../board/YearJump'
import { YearTitle } from '../../../../board/YearTitle'
import { RequestsScope } from '../../../../shell/today/RequestsScope'
import { useDaySheet } from './daySheet'
import { PhoneDay } from './PhoneDay'
import { PhoneMonth, WeekdayLetters } from './PhoneMonth'
import type { Stop } from './place'

// The calendar of a phone (D-518): the month, and a day that rises from it as a part of the same page. The day is chosen
// while it is in sight and only then; the month at rest has none.

interface CalendarProps {
  readonly frame: BoardFrame
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly chosen: CalendarDate | null
  readonly onChoose: (day: CalendarDate | null) => void
  readonly onMonth: (step: -1 | 1) => void
}

function Calendar({ frame, month, today, chosen, onChoose, onMonth }: CalendarProps) {
  const { model, stored } = frame
  const people = useMemo(() => boardPeople(model), [model])
  const weeks = useMemo(() => monthWeeks(month), [month])
  const leaves = useMemo(() => [...stored.values()], [stored])
  const actionsOf = useRowActions(leaves)
  const source = useMemo((): RowSource => ({ today, stored, actionsOf }), [today, stored, actionsOf])
  const soldiers = useMemo(() => people.map((person) => person.item.soldier), [people])
  const creation = useLeaveCreation(soldiers)
  const creatable = useMemo(() => new Set(creation.soldiers.map((soldier) => soldier.id)), [creation.soldiers])
  const { open } = usePanel()

  const [opens] = useState<Stop>(chosen === null ? 0 : 1)
  const [stop, setStop] = useState<Stop>(opens)
  const [weekPx, setWeekPx] = useState(0)
  const sheet = useDaySheet(opens, {
    weeks: weeks.length,
    chosenWeek: chosen === null ? 0 : weeks.findIndex((week) => week.includes(chosen)),
    onLift: () => {
      if (chosen === null) onChoose(dayOfMonth(month, today))
    },
    onStop: setStop,
    onRest: (rested) => {
      if (rested === 0) onChoose(null)
    },
    onWeekPx: setWeekPx,
  })
  // The phone's back and Escape send the day back down, as they close whatever opened last (D-337).
  const risen = stop !== 0
  const lower = useCallback(() => {
    sheet.goTo(0)
  }, [sheet])
  useOverlayLayer(risen, lower)
  useEscape(risen, lower)
  const swipe = useSwipe((direction) => {
    // The month runs right to left: a finger moving right brings the next month in.
    if (stop !== 0) return
    if (direction === 'right') onMonth(1)
    if (direction === 'left') onMonth(-1)
  })
  const onDay = useCallback(
    (day: CalendarDate) => {
      if (day === chosen && sheet.stop() === 1) {
        sheet.goTo(0)
        return
      }
      if (day === chosen) return
      onChoose(day)
      if (sheet.stop() === 0) sheet.goTo(1)
    },
    [chosen, onChoose, sheet],
  )
  const onAsk = useCallback(
    (soldierId: SoldierId) => {
      const draft = chosen === null ? null : startsLeave(soldierId, chosen, today, creatable.has(soldierId))
      if (draft === null) return null
      return () => {
        open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft })
      }
    },
    [chosen, today, creatable, open],
  )
  const { bindRoot, bindReserve } = sheet
  const [firstWeek] = weeks
  return (
    <div className="flex h-full flex-col">
      <WeekdayLetters week={firstWeek ?? []} />
      <div
        ref={bindRoot}
        onPointerDownCapture={swipe.onPointerDown}
        onPointerUpCapture={swipe.onPointerUp}
        onPointerCancel={swipe.onPointerCancel}
        className="relative min-h-none flex-1 touch-none overflow-hidden select-none"
      >
        <PhoneMonth
          people={people}
          weeks={weeks}
          month={month}
          today={today}
          chosen={chosen}
          weekPx={weekPx}
          onDay={(day) => {
            if (!swipe.consumed()) onDay(day)
          }}
        />
        <section aria-label={t('board.dayPanel')} inert={stop === 0} className="cal-day absolute inset-x-none top-none z-2 flex flex-col bg-canvas">
          {chosen === null ? null : <PhoneDay key={chosen} day={chosen} people={people} source={source} sheet={sheet} stop={stop} onAsk={onAsk} />}
        </section>
        {/* What the floating bar keeps of the room. Measured, never seen. */}
        <div ref={bindReserve} aria-hidden className="pointer-events-none invisible absolute bottom-none h-above-bottom-bar" />
      </div>
    </div>
  )
}

export function PhoneCalendarEngine({ today }: { readonly today: CalendarDate }) {
  const { day, select } = useBoardDay()
  const named = day ?? today
  const [month, setMonth] = useState(named)
  const [chosen, setChosen] = useState<CalendarDate | null>(() => (opensRisen(named, today) ? named : null))
  const [year, setYear] = useState(false)
  const window = useMemo(() => reachWindow(monthReach(month), today), [month, today])

  // The board's day follows what is in sight, so another view opens there: the chosen day, or the month's own.
  const left = chosen ?? dayOfMonth(month, today)
  // A day named from outside (a press on the tab, a link, the way back in the history) opens as it would the first time.
  const [held, setHeld] = useState(named)
  const [visit, setVisit] = useState(0)
  if (held !== named) {
    setHeld(named)
    if (named !== left) {
      setMonth(named)
      setChosen(opensRisen(named, today) ? named : null)
      setYear(false)
      setVisit(visit + 1)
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
  const go = useCallback((to: CalendarDate) => {
    setYear(false)
    setChosen(null)
    setMonth(to)
  }, [])
  return (
    <PhoneBoardScreen
      today={today}
      month={month}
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
        go(today)
      }}
    >
      {year ? (
        <YearJump month={month} today={today} onMonth={go} />
      ) : (
        <RequestsScope>
          <BoardEngine window={window} today={today} keepLast>
            {(frame) => (
              <Calendar
                key={`${month.slice(0, 7)}:${String(visit)}`}
                frame={frame}
                month={month}
                today={today}
                chosen={chosen}
                onChoose={setChosen}
                onMonth={(step) => {
                  go(steppedMonthDay(month, step, today))
                }}
              />
            )}
          </BoardEngine>
        </RequestsScope>
      )}
    </PhoneBoardScreen>
  )
}
