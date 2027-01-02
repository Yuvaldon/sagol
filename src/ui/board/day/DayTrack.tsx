import type { CalendarDate } from '@contracts'
import { dayBeside } from '@logic'
import type { ReactNode } from 'react'
import { rowKeeps, useSideTrack, type SideTrackEvents } from '../../patterns/sideTrack'
import { DayAround, EventDay, type EventDayProps } from './EventDay'

// The day under a board, and the days before and after it on one track (D-590): a finger that goes sideways on it brings the next
// one in, as the months do (D-556). Under the calendar, half a screen and whole, and under the timeline.

const ALWAYS = () => true

export interface DayTrackProps extends Omit<EventDayProps, 'children'> {
  readonly dayOf: (day: CalendarDate) => ReactNode
  /** Another day came in. */
  readonly onDay: (day: CalendarDate) => void
  /** What stands above the days and goes with them (D-591). */
  readonly above?: Pick<SideTrackEvents, 'onSlide' | 'onMoving'>
}

export function DayTrack({ dayOf, onDay, above, ...shown }: DayTrackProps) {
  const { day, sheet, aside } = shown
  const { bindTrack, room } = useSideTrack({
    rests: ALWAYS,
    kept: rowKeeps,
    ...above,
    onStep: (step) => {
      // Where the reader was belongs to the day that left.
      sheet.remember(null)
      onDay(dayBeside(day, step))
    },
  })
  const beside = (step: -1 | 1) =>
    room === null ? null : (
      <div aria-hidden inert data-day-beside={step} className={`absolute inset-none flex flex-col ${step === 1 ? '-translate-x-full' : 'translate-x-full'}`}>
        <DayAround day={dayBeside(day, step)} aside={aside}>
          {dayOf(dayBeside(day, step))}
        </DayAround>
      </div>
    )
  return (
    <div ref={bindTrack} className="side-own relative min-h-none flex-1 touch-pan-y overflow-hidden">
      <div className="side-track absolute inset-none">
        {beside(-1)}
        <div className="absolute inset-none flex flex-col">
          <EventDay key={day} {...shown}>
            {dayOf(day)}
          </EventDay>
        </div>
        {beside(1)}
      </div>
    </div>
  )
}
