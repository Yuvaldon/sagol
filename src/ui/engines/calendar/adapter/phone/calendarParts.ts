import { BOARD, MOTION } from '@config'
import type { CalendarDate } from '@contracts'
import { eventLanes, heldRange, monthWeeks, pressedRange, type CalendarEvent, type MarkedDays, type RoundDay } from '@logic'
import { useMemo, type ReactNode } from 'react'
import type { SideRoom } from '../../../../patterns/sideTrack'
import { eventLinesOf, inWords, monthWeekPx, placeVars, standing, type MonthStand } from './place'

// What the calendar of the pilot's two screens is made of upright and on its side: what a month writes, and the
// days marked on it.

export const NONE: readonly never[] = []
/** What the floating bar keeps of the room. Measured, never seen. */
export const RESERVE = 'pointer-events-none invisible absolute bottom-none h-above-bottom-bar'

export interface CalendarProps {
  /** Another one starts the month anew, at rest. */
  readonly visit: number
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
  /** A finger brought the day beside the chosen one (D-590). */
  readonly onDayBeside: (day: CalendarDate) => void
  /** The days marked for a request (D-560). */
  readonly range: MarkedDays | null
  readonly onRange: (range: MarkedDays | null) => void
  readonly onMonth: (step: -1 | 1) => void
  /** What stands across from the day's name, and what is on the day. */
  readonly aside?: ReactNode
  /** What is on the day asks for the whole screen (D-570). */
  readonly full?: boolean
  readonly dayOf: (day: CalendarDate) => ReactNode
}

/** What a month writes in its weeks, when one of them is `weekPx` high. */
export function useMonthLines({ events, days, declined, month }: Pick<CalendarProps, 'events' | 'days' | 'declined' | 'month'>, weekPxOf: (weeks: number) => number) {
  const weeks = useMemo(() => monthWeeks(month), [month])
  const lanes = useMemo(() => weeks.map((week) => eventLanes(events, week, { declined })), [events, weeks, declined])
  const most = useMemo(() => Math.max(0, ...lanes.flatMap((week) => week.map((held) => held.lane + 1))), [lanes])
  const weekPx = weekPxOf(weeks.length)
  // One soldier's own words take two lines where there is room; the names of many take one each.
  const roomy = days !== null && inWords(weekPx, most)
  return { weeks, lanes, roomy, lines: roomy ? Math.max(1, most) : eventLinesOf(weekPx, most) }
}

type Written = Pick<CalendarProps, 'events' | 'days' | 'declined' | 'month' | 'chosen'>

/** A month that stands in a room as it is, with no finger on it: what it writes there, and where its parts are. */
export function useStandingMonth(shown: Written, room: SideRoom, stand: MonthStand) {
  const frameOf = (weeks: number) => ({ ...room, weeks })
  const { weeks, lanes, roomy, lines } = useMonthLines(shown, (count) => monthWeekPx({ ...frameOf(count), writes: 'names' }))
  const { chosen } = shown
  const week = chosen === null ? 0 : weeks.findIndex((held) => held.includes(chosen))
  const place = standing(stand, { ...frameOf(weeks.length), writes: roomy ? 'words' : 'names' }, week)
  // Beside its day and too low for a name, it has the lines of a month over half a screen.
  return { weeks, lanes, inWords: roomy, lines: stand === 'beside' && place.words === 0 ? BOARD.calendar.events.low : lines, place: placeVars(place) }
}

export interface Marking {
  /** A day was held: a range begins there. */
  readonly hold: (day: CalendarDate) => void
  /** Whether a press on a day ended a range that waited for it; any other press lets go of the range there was. */
  readonly ends: (day: CalendarDate) => boolean
}

/** The days a finger marks for a request (D-560). */
export function useMarking({ range, onRange, onChoose }: Pick<CalendarProps, 'range' | 'onRange' | 'onChoose'>): Marking {
  return useMemo(
    () => ({
      hold: (day) => {
        onRange(heldRange(day))
        onChoose(day)
        // Where the phone can, a touch of it says that the day was taken.
        if ('vibrate' in navigator) navigator.vibrate(MOTION.touchMs)
      },
      ends: (day) => {
        if (range !== null && range.to === null) {
          const marked = pressedRange(range, day)
          onRange(marked)
          onChoose(marked.from)
          return true
        }
        if (range !== null) onRange(null)
        return false
      },
    }),
    [range, onRange, onChoose],
  )
}
