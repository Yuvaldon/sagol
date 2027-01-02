import { GESTURE } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useOverlayLayer, type DayStop } from '@logic'
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { BoardFrame } from '../../../../board/BoardEngine'
import { useStillDay, type DayStand } from '../../../../board/day/dayStand'
import { DayTrack } from '../../../../board/day/DayTrack'
import { usePeopleDay } from '../../../../board/day/peopleDay'
import { useEscape } from '../../../../board/escape'
import { reducedMotion } from '../../../../patterns/pointer'
import { useSheetGesture } from '../../../../patterns/sheetGesture'

// The marked day under the timeline (D-564), as the calendar has it: its requests, its turns and its report. Upright it takes
// the lower half and the rows go on above it, and a finger, the report or a row that has no room raises it up to the dates; on
// its side it stands beside them. A pull down on it, Escape and the phone's back close it.

const STOPS = { under: ['h-stop-half', 'h-under-dates'], beside: ['h-full'] } as const

export interface DayUnderProps {
  readonly frame: BoardFrame
  readonly day: CalendarDate
  readonly today: CalendarDate
  /** The phone lies on its side. */
  readonly beside: boolean
  /** A finger brought the day beside it (D-590). */
  readonly onDay: (day: CalendarDate) => void
  readonly onClose: () => void
  /** Hands over what sends it away by its own movement, and NULL when it is gone. */
  readonly bindClose: (close: (() => void) | null) => void
}

/** The day as a sheet of two heights: what raises it asks by the same words as the calendar's. */
function useRisingDay(panel: RefObject<HTMLElement | null>, tallest: RefObject<HTMLElement | null>) {
  const [stop, setStop] = useState<DayStop>(1)
  const list = useRef<HTMLElement | null>(null)
  const raised = useRef<number | null>(null)
  const at = useRef(stop)
  /** The list's place once the day stands where it was sent. */
  const then = useRef<number | null>(null)
  useLayoutEffect(() => {
    at.current = stop
    if (then.current !== null) list.current?.scrollTo({ top: then.current })
    then.current = null
  }, [stop])
  const [stand] = useState<DayStand>(() => {
    const goWith = (to: DayStop, scrollTop: number) => {
      if (at.current === to) {
        list.current?.scrollTo({ top: scrollTop, behavior: reducedMotion() ? 'auto' : 'smooth' })
        return
      }
      at.current = to
      then.current = scrollTop
      setStop(to)
    }
    return {
      remember: (top) => {
        raised.current = top
      },
      remembered: () => raised.current,
      bindList: (element) => {
        list.current = element
      },
      goTo: (to) => {
        goWith(to, list.current?.scrollTop ?? 0)
      },
      goWith,
      stop: () => at.current,
      listPx: (of) => {
        if (panel.current === null || list.current === null) return 0
        const grown = of === 2 && tallest.current !== null ? tallest.current.offsetHeight - panel.current.offsetHeight : 0
        return list.current.clientHeight + grown
      },
    }
  })
  return { stop, setStop, stand }
}

export function DayUnder({ frame, day, today, beside, onDay, onClose, bindClose }: DayUnderProps) {
  const { aside, full, dayOf } = usePeopleDay(frame, day, today)
  const panel = useRef<HTMLElement>(null)
  const tallest = useRef<HTMLSpanElement>(null)
  const still = useStillDay()
  const { stop, setStop, stand } = useRisingDay(panel, tallest)
  const { close } = useSheetGesture({
    sheet: panel,
    stops: beside ? STOPS.beside : STOPS.under,
    stop: beside ? 0 : stop - 1,
    onStop: (next) => {
      if (!beside) setStop(next === 0 ? 1 : 2)
    },
    onClose,
    ...(beside ? { closeAfterPx: GESTURE.closeAfterPx } : {}),
  })
  useEffect(() => {
    bindClose(close)
    return () => {
      bindClose(null)
    }
  }, [bindClose, close])
  useOverlayLayer(true, close)
  useEscape(true, close)
  return (
    // Its own ground to move on: what the sheet fades and copies as it leaves is this, and never the board.
    <div className={beside ? 'relative z-4 h-full shrink-0 border-s border-divider-strong' : 'pointer-events-none absolute inset-none z-4'} style={beside ? { width: '35%' } : undefined}>
      {beside ? <span aria-hidden className="split-handle split-handle-beside" /> : null}
      {/* How high it can be. Measured, never seen. */}
      {beside ? null : <span ref={tallest} aria-hidden className="invisible absolute h-under-dates" />}
      <section ref={panel} aria-label={t('board.dayPanel')} className={`flex flex-col bg-canvas ${beside ? 'h-full' : `enter-surface pointer-events-auto absolute inset-x-none bottom-none border-t border-divider-strong ${stop === 2 ? STOPS.under[1] : ''}`}`} style={beside || stop === 2 ? undefined : { height: '40%' }}>
        {beside ? null : <span aria-hidden className="split-handle split-handle-under" />}
        <DayTrack day={day} sheet={beside ? still : stand} stop={beside ? null : stop} aside={aside} full={full} dayOf={dayOf} onDay={onDay} />
      </section>
    </div>
  )
}
