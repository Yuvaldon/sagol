import type { DayStop } from '@logic'
import { useRef, useState } from 'react'
import { reducedMotion } from '../../patterns/pointer'

/** What moves the day: a finger's sheet, or nothing where it stands still. */
export interface DayStand {
  readonly bindList: (element: HTMLElement | null) => void
  readonly goTo: (stop: DayStop) => void
  /** To a stop with the list's own scroll, as one movement. */
  readonly goWith: (stop: DayStop, scrollTop: number) => void
  readonly stop: () => DayStop
  /** The height of the day's rows at a stop. */
  readonly listPx: (stop: DayStop) => number
}

/** A day that stands where it is: only its rows move. */
export function useStillDay(): DayStand {
  const list = useRef<HTMLElement | null>(null)
  const [stand] = useState<DayStand>(() => ({
    bindList: (element) => {
      list.current = element
    },
    goTo: () => undefined,
    goWith: (_, scrollTop) => {
      list.current?.scrollTo({ top: scrollTop, behavior: reducedMotion() ? 'instant' : 'smooth' })
    },
    stop: () => 1,
    listPx: () => list.current?.clientHeight ?? 0,
  }))
  return stand
}
