import { BOARD } from '@config'
import type { CalendarDate } from '@contracts'
import { dayInSight, middleDay, openingDay, reachFor, reachWindow, useBoardDay, useBoardMark, useRowSize, type Reach } from '@logic'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BoardEngine } from '../../../../board/BoardEngine'
import { MonthJump } from '../../../../board/MonthJump'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { useIsSideways } from '../../../../patterns/media'
import { useFocusMode } from '../../../../shell/focusMode'
import { monthTitle } from '../../../../board/title'
import { PhoneTimeline } from './PhoneTimeline'
import { TimelineChoices } from './TimelineChoices'
import type { Sight, SightHandle } from './sight'

// The timeline of a phone in its frame (D-511): it opens on the week of the board's day, reads more days on either side
// before an end comes near, and leaves the board's day on what it shows, so another view opens there.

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
  const [reach, setReach] = useState<Reach>(() => reachFor(null, opening, BOARD.phone.days))
  const handle = useRef<SightHandle | null>(null)
  const window = useMemo(() => reachWindow(reach, today), [reach, today])
  const month = middleDay(sight.lead, sight.count)

  const marked = mark?.day
  const onRest = useCallback(
    (rested: Sight) => {
      setSight(rested)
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
      title={
        <MonthJump
          month={month}
          today={today}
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
      options={<TimelineChoices count={sight.count} onCount={setWanted} size={size} onSize={setSize} />}
    >
      <BoardEngine window={window} today={today} keepLast>
        {(frame) => (
          <PhoneTimeline
            frame={frame}
            size={size}
            wanted={sideways ? asked.sideways : asked.upright}
            opening={opening}
            corner={focusMode.on ? monthTitle(month, today) : null}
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
