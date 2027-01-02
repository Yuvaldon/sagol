import { BOARD } from '@config'
import type { CalendarDate } from '@contracts'
import { dayInSight, daysInSight, middleDay, openingDay, reachFor, reachWindow, useBoardDay, useBoardMark, useOnDay, useRowSize, type Reach } from '@logic'
import { t } from '@i18n'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps } from 'react'
import { createPortal } from 'react-dom'
import { BoardEngine, type BoardFrame } from '../../../../board/BoardEngine'
import { MonthJump } from '../../../../board/MonthJump'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { useIsSideways } from '../../../../patterns/media'
import { useFocusMode } from '../../../../shell/focusMode'
import { monthTitle, rangeWords } from '../../../../board/title'
import { PhoneTimeline } from './PhoneTimeline'
import { DayPills } from './DayPills'
import { TimelineChoices } from './TimelineChoices'
import type { Sight, SightHandle } from './sight'

// The timeline of a phone in its frame (D-511): it opens on the week of the board's day, reads more days on either side
// before an end comes near, and leaves the board's day on what it shows, so another view opens there.

/** As many days as it opens on are also the most, upright and on its side (D-539). */
const COUNTS = {
  upright: { fewest: BOARD.phone.closestDays, most: BOARD.phone.days },
  sideways: { fewest: BOARD.phone.closestDays, most: BOARD.phone.sidewaysDays },
} as const

/** The timeline and, while a day is marked, who is present on it and who is away, beside "today" in the head (D-515). */
function OnDayTimeline({ frame, beside, ...timeline }: Omit<ComponentProps<typeof PhoneTimeline>, 'shown' | 'empty'> & { readonly frame: BoardFrame; readonly beside: HTMLElement | null }) {
  const { mark, show } = useBoardMark()
  const onDay = useOnDay(frame.model, mark?.day, mark?.only)
  return (
    <>
      <PhoneTimeline
        {...timeline}
        frame={frame}
        shown={onDay?.items ?? frame.model.items}
        empty={
          <p role="status" className="text-body text-text-muted">
            {t(mark?.only === 'away' ? 'timeline.everyonePresent' : 'timeline.nobodyPresent')}
          </p>
        }
      />
      {onDay === null || beside === null ? null : createPortal(<DayPills counts={onDay.counts} only={mark?.only} onShow={show} />, beside)}
    </>
  )
}

export function PhoneTimelineEngine({ today }: { readonly today: CalendarDate }) {
  const { day, select } = useBoardDay()
  const { mark, toggle } = useBoardMark()
  const { size, set: setSize } = useRowSize()
  const focusMode = useFocusMode()
  const [opening] = useState(() => openingDay(day ?? today))
  // Upright and on its side the phone keeps a number of days of its own, so turning it and back changes nothing.
  const sideways = useIsSideways()
  const [asked, setAsked] = useState<{ readonly upright: number; readonly sideways: number }>({ upright: BOARD.phone.days, sideways: BOARD.phone.sidewaysDays })
  const setWanted = useCallback(
    (count: number) => {
      setAsked((held) => (sideways ? { ...held, sideways: count } : { ...held, upright: count }))
    },
    [sideways],
  )
  const [sight, setSight] = useState<Sight>(() => ({ lead: opening, count: BOARD.phone.days }))
  const [rest, setRest] = useState(sight)
  const [reach, setReach] = useState<Reach>(() => reachFor(null, opening, BOARD.phone.days))
  const handle = useRef<SightHandle | null>(null)
  const [beside, setBeside] = useState<HTMLElement | null>(null)
  const window = useMemo(() => reachWindow(reach, today), [reach, today])
  const month = middleDay(sight.lead, sight.count)

  const marked = mark?.day
  const onRest = useCallback(
    (rested: Sight) => {
      setSight(rested)
      setRest(rested)
      setReach((held) => reachFor(held, rested.lead, rested.count))
      const left = dayInSight(rested.lead, rested.count, today, marked)
      if (left !== (day ?? today)) select(left)
    },
    [select, marked, day, today],
  )
  const go = useCallback((to: CalendarDate, smoothly: boolean) => {
    const lead = openingDay(to)
    setReach((held) => (lead >= held.from && to <= held.to ? held : reachFor(null, lead, BOARD.phone.days)))
    handle.current?.go(lead, smoothly)
  }, [])
  const bind = useCallback((bound: SightHandle | null) => {
    handle.current = bound
  }, [])
  // A day named from outside (a press on the tab, a link, the way back in the history) brings its week into sight; the
  // day this board leaves itself on is always in sight, so it moves nothing.
  const named = day ?? today
  const seen = useRef(sight)
  useEffect(() => {
    seen.current = sight
  }, [sight])
  useEffect(() => {
    const { lead, count } = seen.current
    if (dayInSight(lead, count, named, named) !== named) go(named, true)
  }, [named, go])

  return (
    <PhoneBoardScreen
      today={today}
      month={month}
      sight={daysInSight(sight.lead, sight.count)}
      title={
        <MonthJump
          month={month}
          today={today}
          note={rangeWords(sight.count)}
          onDay={(to) => {
            go(to, true)
            if (to !== marked) toggle({ day: to })
          }}
        />
      }
      onToday={() => {
        if (marked !== undefined) toggle({ day: marked })
        go(today, true)
      }}
      bindBeside={setBeside}
      options={<TimelineChoices count={sight.count} onCount={setWanted} size={size} onSize={setSize} />}
    >
      <BoardEngine window={window} today={today} keepLast>
        {(frame) => (
          <OnDayTimeline
            frame={frame}
            beside={beside}
            size={size}
            wanted={sideways ? asked.sideways : asked.upright}
            counts={sideways ? COUNTS.sideways : COUNTS.upright}
            opening={opening}
            on={named}
            corner={focusMode.on ? monthTitle(month, today) : null}
            rest={rest}
            onSight={setSight}
            onRest={onRest}
            onCount={setWanted}
            bind={bind}
          />
        )}
      </BoardEngine>
    </PhoneBoardScreen>
  )
}
