import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { dayOfMonth, monthWeeks, steppedMonthDay } from '@logic'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type CSSProperties } from 'react'
import { useStillDay } from '../../../../board/day/dayStand'
import { DayTrack } from '../../../../board/day/DayTrack'
import { useShellChrome } from '../../../../shell/chrome'
import { useSideRail } from '../../../../shell/screens/sideBoard'
import { NONE, useMarking, useStandingMonth, type CalendarProps } from './calendarParts'
import { EventMonth } from './EventMonth'
import { MonthAbove } from './MonthAbove'
import { MonthBeside } from './MonthBeside'
import { useMonthTurn } from './monthTurn'
import { useSideTrack, type SideRoom } from '../../../../patterns/sideTrack'
import { WeekdayLetters } from './PhoneMonth'

// The calendar on a phone that lies on its side (D-565): the whole month at the start and its chosen day beside it, always. A
// press on a day shows it, and nothing rises.

const ALWAYS = () => true

/** The month in sight, as high as the room under its letters. */
function MonthInRoom({ room, ...calendar }: CalendarProps & { readonly room: SideRoom }) {
  const { days, nameOf, month, today, chosen, range, onRange, onChoose } = calendar
  const { place, ...written } = useStandingMonth(calendar, room, 'beside')
  const marking = useMarking({ range, onRange, onChoose })
  const onDay = useCallback(
    (day: CalendarDate) => {
      if (!marking.ends(day)) onChoose(day)
    },
    [marking, onChoose],
  )
  return (
    <div className="absolute inset-none" style={place as CSSProperties}>
      <EventMonth {...written} days={days} nameOf={nameOf} month={month} today={today} chosen={chosen ?? dayOfMonth(month, today)} range={range} onDay={onDay} onHold={marking.hold} />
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
  /** Alone it has the whole height; otherwise the bar stands at its foot. */
  const rail = useSideRail()
  const turn = useMonthTurn({ month, day, stop: 1 })
  const beside = (step: -1 | 1) => {
    if (track.room === null) return null
    const to = steppedMonthDay(month, step, today)
    return <MonthBeside {...calendar} step={step} month={to} chosen={dayOfMonth(to, today)} room={track.room} stand="beside" />
  }
  const week = useMemo(() => monthWeeks(month)[0], [month])
  return (
    <div className="flex h-full">
      <div className={`flex h-full min-w-none flex-1 flex-col ${rail ? 'pt-xs' : 'pb-above-bottom-bar'}`}>
        <WeekdayLetters week={week ?? NONE} />
        <div ref={bind} className="relative min-h-none flex-1 touch-none overflow-hidden select-none">
          <div className="side-track absolute inset-none">
            {beside(-1)}
            {room.height === 0 ? null : (
              <MonthAbove {...calendar} turn={turn} room={() => room} stand="beside">
                <MonthInRoom {...calendar} room={room} />
              </MonthAbove>
            )}
            {beside(1)}
          </div>
        </div>
      </div>
      <section aria-label={t('board.dayPanel')} className="w-day-beside flex h-full shrink-0 flex-col">
        <DayTrack day={day} sheet={still} stop={null} aside={aside} dayOf={dayOf} onDay={onDayBeside} above={turn.above} />
      </section>
    </div>
  )
}
