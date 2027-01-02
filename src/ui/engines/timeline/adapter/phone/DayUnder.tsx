import { GESTURE } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useOverlayLayer } from '@logic'
import { useEffect, useRef } from 'react'
import type { BoardFrame } from '../../../../board/BoardEngine'
import { useStillDay } from '../../../../board/day/dayStand'
import { EventDay } from '../../../../board/day/EventDay'
import { usePeopleDay } from '../../../../board/day/peopleDay'
import { useEscape } from '../../../../board/escape'
import { useSheetGesture } from '../../../../patterns/sheetGesture'

// The marked day under the timeline (D-564), as the calendar has it: its requests, its turns and its report. Upright it takes
// the lower half and the rows go on above it; on its side it stands beside them. A pull down on it, Escape and the phone's
// back close it.

const STOPS = { under: ['h-stop-half'], beside: ['h-full'] } as const
const NO_STOP = () => undefined

export interface DayUnderProps {
  readonly frame: BoardFrame
  readonly day: CalendarDate
  readonly today: CalendarDate
  /** The phone lies on its side. */
  readonly beside: boolean
  readonly onClose: () => void
  /** Hands over what sends it away by its own movement, and NULL when it is gone. */
  readonly bindClose: (close: (() => void) | null) => void
}

export function DayUnder({ frame, day, today, beside, onClose, bindClose }: DayUnderProps) {
  const { aside, dayOf } = usePeopleDay(frame, day, today)
  const panel = useRef<HTMLElement>(null)
  const still = useStillDay()
  const { close } = useSheetGesture({ sheet: panel, stops: beside ? STOPS.beside : STOPS.under, stop: 0, onStop: NO_STOP, onClose, closeAfterPx: GESTURE.closeAfterPx })
  useEffect(() => {
    bindClose(close)
    return () => {
      bindClose(null)
    }
  }, [bindClose, close])
  useOverlayLayer(true, close)
  useEscape(true, close)
  return (
    <section ref={panel} aria-label={t('board.dayPanel')} className={`flex flex-col bg-canvas ${beside ? 'h-full w-1/2 shrink-0' : 'enter-surface absolute inset-x-none bottom-none z-4 h-stop-half'}`}>
      <EventDay key={day} day={day} sheet={still} stop={null} aside={aside}>
        {dayOf(day)}
      </EventDay>
    </section>
  )
}
