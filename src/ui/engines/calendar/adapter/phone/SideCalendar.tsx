import { BOARD } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { dayOfMonth, monthWeeks } from '@logic'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { useStillDay } from '../../../../board/day/dayStand'
import { DayTrack } from '../../../../board/day/DayTrack'
import { useShellChrome } from '../../../../shell/chrome'
import { useSideFrame } from '../../../../shell/screens/sideBoard'
import { NONE, useMarking, useMonthLines, type CalendarProps } from './calendarParts'
import { EventMonth } from './EventMonth'
import { MonthBeside } from './MonthBeside'
import { useSideTrack, type SideRoom } from '../../../../patterns/sideTrack'
import { WeekdayLetters } from './PhoneMonth'
import { monthWeekPx, placedBeside, placeVars } from './place'

// The calendar on a phone that lies on its side (D-565): the whole month at the start and its chosen day beside it, always. A
// press on a day shows it, and nothing rises.

const ALWAYS = () => true

/** The month in sight, as high as the room under its letters. */
function MonthInRoom({ room, ...calendar }: CalendarProps & { readonly room: SideRoom }) {
  const { events, days, nameOf, declined, month, today, chosen, range, onRange, onChoose } = calendar
  const frameOf = (weeks: number) => ({ ...room, weeks })
  const { weeks, lanes, roomy, lines } = useMonthLines({ events, days, declined, month }, (count) => monthWeekPx({ ...frameOf(count), writes: 'names' }))
  const marking = useMarking({ range, onRange, onChoose })
  const onDay = useCallback(
    (day: CalendarDate) => {
      if (!marking.ends(day)) onChoose(day)
    },
    [marking, onChoose],
  )
  const place = placedBeside({ ...frameOf(weeks.length), writes: roomy ? 'words' : 'names' })
  return (
    <div className="absolute inset-none" style={{ ...placeVars(place), ...(place.words === 0 ? {} : { '--pill-top': '33px', '--pill-step': '19px' }) } as CSSProperties}>
      <EventMonth weeks={weeks} lanes={lanes} days={days} nameOf={nameOf} month={month} today={today} chosen={chosen ?? dayOfMonth(month, today)} range={range} lines={place.words === 0 ? BOARD.calendar.events.low : lines} inWords={roomy} onDay={onDay} onHold={marking.hold} />
    </div>
  )
}

/** How high an element is, as it changes. */
function useHeight(element: HTMLElement | null): number {
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    if (element === null) return undefined
    const measure = () => {
      setHeight(element.clientHeight)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [element])
  return height
}

export function SideCalendar(calendar: CalendarProps) {
  const { month, today, chosen, range, onMonth, aside, dayOf, onDayBeside } = calendar
  const { chooseDay } = useShellChrome()
  const frame = useSideFrame()
  const track = useSideTrack({ rests: ALWAYS, onStep: onMonth })
  const [element, setElement] = useState<HTMLElement | null>(null)
  const room: SideRoom = { height: useHeight(element), reserve: 0 }
  const { bindTrack } = track
  const bind = useCallback(
    (bound: HTMLElement | null) => {
      setElement(bound)
      bindTrack(bound)
    },
    [bindTrack],
  )
  const day = chosen ?? dayOfMonth(month, today)
  useEffect(() => {
    chooseDay(range?.from ?? day, range?.to)
    return () => {
      chooseDay(null)
    }
  }, [chooseDay, day, range])
  const still = useStillDay()
  const week = useMemo(() => monthWeeks(month)[0], [month])
  return (
    <div className="flex h-full">
      {/* The circle that holds the head and the bar stands beside the month, not over its days. */}
      <div className={`flex h-full min-w-none flex-1 flex-col ${frame ? 'ps-above-bottom-bar pt-xs' : 'pb-above-bottom-bar'}`}>
        <WeekdayLetters week={week ?? NONE} />
        <div ref={bind} className="relative min-h-none flex-1 touch-none overflow-hidden select-none">
          <div className="side-track absolute inset-none">
            {track.room === null ? null : <MonthBeside {...calendar} step={-1} room={track.room} />}
            {room.height === 0 ? null : <MonthInRoom {...calendar} room={room} />}
            {track.room === null ? null : <MonthBeside {...calendar} step={1} room={track.room} />}
          </div>
        </div>
      </div>
      <section aria-label={t('board.dayPanel')} className="flex h-full shrink-0 flex-col" style={{ width: '36%' }}>
        <DayTrack day={day} sheet={still} stop={null} aside={aside} dayOf={dayOf} onDay={onDayBeside} />
      </section>
    </div>
  )
}
