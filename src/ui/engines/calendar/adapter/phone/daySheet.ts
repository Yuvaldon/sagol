import { GESTURE, MOTION, BOARD } from '@config'
import { animate } from 'motion/react'
import { useLayoutEffect, useMemo } from 'react'
import { claimOf, createVelocityTracker } from '../../../../patterns/gesture'
import { keepsFinger, reducedMotion, scrollOf, scrollerOf, swallowNextClick } from '../../../../patterns/pointer'
import { dayTop, landing, monthWeekPx, placed, placeOf, type CalendarFrame, type Stop, type Writes } from './place'

// The day of a phone's calendar under a finger, a press and a row that opens (D-518): it writes the one number of
// `place` to the page on every frame, with no render. A drag anywhere on the month or the day's title moves it one to
// one; on the day's rows the list scrolls first, and only where it has no more to show does the same drag move the day.

/** What the page is told as things move. */
export interface SheetEvents {
  /** The month's weeks, and the place of the chosen day's among them. */
  readonly weeks: number
  readonly chosenWeek: number
  /** What a cell writes, in the calendar of the pilot's two screens (D-536). */
  readonly writes?: Writes
  /** A finger starts to raise the day with none chosen. */
  readonly onLift: () => void
  /** It is on its way to a stop, or was put there. */
  readonly onStop: (stop: Stop) => void
  /** It is still, at a stop. */
  readonly onRest: (stop: Stop) => void
  /** The month's rows have another height: how many leaves a cell names follows it. */
  readonly onWeekPx: (px: number) => void
}

export interface DaySheet {
  readonly bindRoot: (element: HTMLElement | null) => void
  readonly bindList: (element: HTMLElement | null) => void
  readonly bindReserve: (element: HTMLElement | null) => void
  readonly goTo: (stop: Stop) => void
  /** To a stop with the list's own scroll, as one movement. */
  readonly goWith: (stop: Stop, scrollTop: number) => void
  readonly stop: () => Stop
  /** The height of the day's rows at a stop. */
  readonly listPx: (stop: Stop) => number
}

const EASE = [0.2, 0.8, 0.2, 1] as const
const NO_EVENTS: SheetEvents = { weeks: 5, chosenWeek: 0, onLift: () => undefined, onStop: () => undefined, onRest: () => undefined, onWeekPx: () => undefined }

interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  readonly scroller: HTMLElement | null
  readonly from: Stop
  readonly at: number
  hold: boolean
  claimed: boolean
}

class Controller implements DaySheet {
  private latest: SheetEvents = NO_EVENTS
  private at = 0
  private target: Stop = 0
  private root: HTMLElement | null = null
  private list: HTMLElement | null = null
  private reserve: HTMLElement | null = null
  private held: CalendarFrame | null = null
  private motion: { readonly stop: () => void } | null = null
  private press: Press | null = null
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)
  private observer: ResizeObserver | null = null

  constructor(opens: Stop) {
    this.at = opens
    this.target = opens
  }

  bindRoot = (element: HTMLElement | null) => {
    this.root?.removeEventListener('pointerdown', this.onDown, true)
    this.root?.removeEventListener('touchmove', this.onTouchMove)
    this.observer?.disconnect()
    this.motion?.stop()
    this.motion = null
    this.root = element
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    if (element === null) return
    element.addEventListener('pointerdown', this.onDown, true)
    element.addEventListener('touchmove', this.onTouchMove, { passive: false })
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    this.observer = new ResizeObserver(() => {
      this.relayout()
    })
    this.observer.observe(element)
  }

  bindList = (element: HTMLElement | null) => {
    this.list = element
  }

  bindReserve = (element: HTMLElement | null) => {
    this.reserve = element
  }

  stop = () => this.target

  /** Whom to tell, as the last render has it. */
  follow = (events: SheetEvents) => {
    this.latest = events
  }

  listPx = (stop: Stop) => {
    const frame = this.frame()
    const title = this.list === null ? 0 : this.list.offsetTop
    return frame.height - dayTop(Math.max(1, stop), frame) - title
  }

  goTo = (stop: Stop) => {
    // A day that goes back down starts again from its first row.
    this.goWith(stop, stop < this.at || stop === 0 ? 0 : (this.list?.scrollTop ?? 0))
  }

  goWith = (stop: Stop, scrollTop: number) => {
    this.motion?.stop()
    this.target = stop
    this.latest.onStop(stop)
    const from = this.at
    const scrolledFrom = this.list?.scrollTop ?? 0
    const land = () => {
      this.motion = null
      this.held = null
      this.apply(stop)
      if (this.list !== null && scrollTop !== scrolledFrom) this.list.scrollTop = scrollTop
      this.latest.onRest(stop)
    }
    if (reducedMotion() || (from === stop && scrollTop === scrolledFrom)) {
      land()
      return
    }
    this.held = this.frame()
    this.motion = animate(0, 1, {
      duration: MOTION.drawerMs / 1000,
      ease: [...EASE],
      onUpdate: (share) => {
        this.apply(from + (stop - from) * share)
        if (this.list !== null && scrollTop !== scrolledFrom) this.list.scrollTop = scrolledFrom + (scrollTop - scrolledFrom) * share
      },
      onComplete: land,
    })
  }

  /** The room, the month or the chosen day changed: what rests takes its new place at once. */
  relayout = () => {
    if (this.root === null) return
    const frame = this.frame()
    this.latest.onWeekPx(monthWeekPx(frame))
    if (this.motion === null && this.press?.claimed !== true) this.apply(this.at)
  }

  private frame(): CalendarFrame {
    return this.held ?? { height: this.root?.clientHeight ?? 0, reserve: this.reserve?.offsetHeight ?? 0, weeks: this.latest.weeks, ...(this.latest.writes === undefined ? {} : { writes: this.latest.writes }) }
  }

  private apply(at: number) {
    this.at = at
    if (this.root === null) return
    const at1 = placed(at, this.frame(), this.latest.chosenWeek)
    const { style } = this.root
    const px = (name: string, value: number) => {
      style.setProperty(name, `${value.toFixed(2)}px`)
    }
    px('--week', at1.weekPx)
    px('--month', at1.monthPx)
    px('--rise', at1.risePx)
    px('--day-top', at1.dayTopPx)
    px('--day-height', at1.dayPx)
    px('--air', at1.airPx)
    px('--pill-top', at1.pillTopPx)
    px('--pill-step', at1.pillStepPx)
    px('--pill', at1.pillPx)
    style.setProperty('--words', at1.words.toFixed(3))
    style.setProperty('--thin', at1.thin.toFixed(3))
    style.setProperty('--lines', at1.lines.toFixed(3))
  }

  private onDown = (event: PointerEvent) => {
    if (this.root === null) return
    // A second finger is nobody's here.
    if (!event.isPrimary) {
      if (this.press?.claimed !== true) this.press = null
      return
    }
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (keepsFinger(event.target, this.root)) return
    this.press = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroller: scrollerOf(event.target, this.root),
      from: this.target,
      at: this.at,
      hold: false,
      claimed: false,
    }
    this.tracker.reset()
    this.tracker.add(event.timeStamp, event.clientY)
  }

  private onMove = (event: PointerEvent) => {
    const press = this.press
    if (press?.pointerId !== event.pointerId || this.root === null) return
    this.tracker.add(event.timeStamp, event.clientY)
    const dy = event.clientY - press.y
    if (!press.claimed) {
      const decided = claimOf(event.clientX - press.x, dy, BOARD.calendar.slopPx, scrollOf(press.scroller), false)
      if (decided === 'release') {
        this.press = null
        return
      }
      press.hold = Math.abs(dy) >= Math.abs(event.clientX - press.x)
      if (decided !== 'drawer') return
      this.motion?.stop()
      this.motion = null
      press.claimed = true
      this.latest.onLift()
      this.held = this.frame()
      try {
        this.root.setPointerCapture(press.pointerId)
      } catch {
        // A pointer already gone has nothing to keep.
      }
    }
    const frame = this.frame()
    this.apply(placeOf(dayTop(press.at, frame) + dy, frame))
  }

  private onUp = (event: PointerEvent) => {
    const press = this.press
    if (press?.pointerId !== event.pointerId) return
    this.press = null
    if (!press.claimed) return
    this.tracker.add(event.timeStamp, event.clientY)
    swallowNextClick({ x: event.clientX, y: event.clientY })
    this.held = null
    this.goTo(landing(this.at, press.from, this.tracker.velocity()))
  }

  // The browser scrolls unless the first moves of a touch are held (D-500).
  private onTouchMove = (event: TouchEvent) => {
    const press = this.press
    if (press !== null && (press.claimed || press.hold) && event.cancelable) event.preventDefault()
  }
}

/** The calendar's day; it opens at `opens`. */
export function useDaySheet(opens: Stop, events: SheetEvents): DaySheet {
  const controller = useMemo(() => new Controller(opens), [opens])
  const { weeks, chosenWeek, writes } = events
  useLayoutEffect(() => {
    controller.follow(events)
  })
  useLayoutEffect(() => {
    controller.relayout()
  }, [controller, weeks, chosenWeek, writes])
  return controller
}
