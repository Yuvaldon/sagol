import type { CalendarDate } from '@contracts'
import { dayBeside, monthHolding, monthWeeks, turnBeside, type DayStop } from '@logic'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { SideTrackEvents } from '../../../../patterns/sideTrack'

// The month goes with the day under it over its end (D-591): as a finger brings in a day of another month, that month comes in above it
// from the same side, by the same share, and where its weeks are more or fewer the day moves up or down with it.

interface Turning {
  readonly month: CalendarDate
  readonly day: CalendarDate | null
  readonly stop: DayStop
  /** How much of the month beside is in, and how many weeks it has; NULL once it is still. */
  readonly onTurn?: (to: { readonly weeks: number; readonly share: number } | null) => void
}

export interface MonthTurn {
  /** What the days' track tells as it moves. */
  readonly above: Pick<SideTrackEvents, 'onSlide' | 'onMoving'>
  readonly bind: (element: HTMLElement | null) => void
  /** The month that comes in, while it does. */
  readonly coming: { readonly step: -1 | 1; readonly month: CalendarDate; readonly day: CalendarDate } | null
}

export function useMonthTurn({ month, day, stop, onTurn }: Turning): MonthTurn {
  const [moving, setMoving] = useState(false)
  const element = useRef<HTMLElement | null>(null)
  const bind = useCallback((bound: HTMLElement | null) => {
    element.current = bound
  }, [])
  const coming = useMemo(() => {
    const step = day === null ? null : turnBeside(month, day, stop)
    if (day === null || step === null) return null
    const to = dayBeside(day, step)
    const holds = monthHolding(month, to)
    return { step, day: to, month: holds, weeks: monthWeeks(holds).length }
  }, [month, day, stop])
  const above = useMemo(
    () => ({
      onMoving: setMoving,
      onSlide: (share: number) => {
        if (coming === null) return
        const into = Math.max(0, share * coming.step)
        element.current?.style.setProperty('--slide', `${(into * coming.step * 100).toFixed(3)}%`)
        onTurn?.(share === 0 ? null : { weeks: coming.weeks, share: into })
      },
    }),
    [coming, onTurn],
  )
  return { above, bind, coming: moving ? coming : null }
}
