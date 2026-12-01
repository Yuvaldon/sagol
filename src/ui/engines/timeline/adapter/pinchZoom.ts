import { BOARD, GESTURE, MOTION } from '@config'
import type { CalendarDate } from '@contracts'
import { animate } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'
import { rubberBand } from '../../../patterns/gesture'
import { reducedMotion } from '../../../patterns/pointer'
import { dayAt, offsetAt, offsetOfDay, pinchStep, pinchedDay, scrollFor, type DayLimits, type ScrollBox } from '../core/zoom'

// Two fingers on a phone's timeline (D-501): the day's width follows them on every move, written to the rows' `--day`
// with no render, and the day between the fingers stays under them. On release the width settles on a spring to the
// range the pinch lands on, a week, a month or a rotation, and only then is the range changed; the new days open with
// the same day under the same place. The scroller is held still while two fingers are down, so a pinch never scrolls,
// and a swipe under way is let go (D-496).

/** The CSS variable every width of the rows is made of. */
export const DAY_VAR = '--day'

export type PinchDirection = 'spread' | 'squeeze'

export interface PinchZoomOptions {
  readonly days: readonly CalendarDate[]
  readonly dayPx: number
  readonly nameColumnPx: number
  readonly limits: DayLimits
  /** The day's width of the range a release steps to, or NULL where the range cannot step that way. */
  readonly target: (direction: PinchDirection) => number | null
  /** Changes the range, once the width has settled. */
  readonly onStep: (direction: PinchDirection) => void
}

interface Anchor {
  readonly day: CalendarDate
  /** How far into the day, 0 to 1. */
  readonly fraction: number
  readonly x: number
}

function spanOf(touches: TouchList): { readonly span: number; readonly x: number } | null {
  const a = touches.item(0)
  const b = touches.item(1)
  if (a === null || b === null) return null
  return { span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 }
}

class PinchZoomController {
  private start: { readonly span: number; readonly day: number } | null = null
  private ratio = 1
  private width = 0
  private x = 0
  private settling: { readonly stop: () => void } | null = null
  private pinched = false
  /** The day to put back under the fingers' place once the stepped range's days are drawn. */
  pending: Anchor | null = null

  private readonly scroller: HTMLElement
  private readonly content: HTMLElement
  private readonly latest: () => PinchZoomOptions

  constructor(scroller: HTMLElement, content: HTMLElement, latest: () => PinchZoomOptions) {
    this.scroller = scroller
    this.content = content
    this.latest = latest
    scroller.addEventListener('touchstart', this.onStart, { passive: true })
    scroller.addEventListener('touchmove', this.onMove, { passive: false })
    scroller.addEventListener('touchend', this.onEnd)
    scroller.addEventListener('touchcancel', this.onEnd)
  }

  dispose(): void {
    this.settling?.stop()
    this.scroller.removeEventListener('touchstart', this.onStart)
    this.scroller.removeEventListener('touchmove', this.onMove)
    this.scroller.removeEventListener('touchend', this.onEnd)
    this.scroller.removeEventListener('touchcancel', this.onEnd)
  }

  /** Whether two fingers are down or just lifted: their taps are not taps. Asking forgets an ended pinch. */
  consumed(): boolean {
    const was = this.pinched
    if (this.start === null && this.settling === null) this.pinched = false
    return was
  }

  /** Whether a pinch or its settling owns the day's width. */
  busy(): boolean {
    return this.start !== null || this.settling !== null
  }

  /** The new range's days are drawn: the day the pinch was on goes back under its place. */
  placeAnchor(): void {
    const anchor = this.pending
    if (anchor === null) return
    const { days, dayPx, nameColumnPx } = this.latest()
    const index = days.indexOf(anchor.day)
    if (index < 0) return
    this.pending = null
    this.scroller.scrollLeft = scrollFor(offsetOfDay(index + anchor.fraction, nameColumnPx, dayPx), anchor.x, this.box())
  }

  private box(): ScrollBox {
    const rect = this.scroller.getBoundingClientRect()
    return { left: rect.left, right: rect.right, rtl: getComputedStyle(this.scroller).direction === 'rtl' }
  }

  /** Shows the days at `width`: the day that was at the fingers' place goes to where they are now, `x`. */
  private show(width: number, x = this.x): void {
    const { nameColumnPx } = this.latest()
    const box = this.box()
    const day = dayAt(offsetAt(this.x, box, this.scroller.scrollLeft), nameColumnPx, this.width)
    this.width = width
    this.x = x
    this.content.style.setProperty(DAY_VAR, `${String(width)}px`)
    this.scroller.scrollLeft = scrollFor(offsetOfDay(day, nameColumnPx, width), x, box)
  }

  private onStart = (event: TouchEvent) => {
    if (event.touches.length !== 2) return
    const at = spanOf(event.touches)
    if (at === null || at.span === 0) return
    this.settling?.stop()
    this.settling = null
    this.pending = null
    this.pinched = true
    this.width = Number.parseFloat(this.content.style.getPropertyValue(DAY_VAR)) || this.latest().dayPx
    this.start = { span: at.span, day: this.width }
    this.ratio = 1
    this.x = at.x
    // Two fingers never scroll: the scroller is held where it is until the pinch settles.
    this.scroller.style.overflow = 'hidden'
  }

  private onMove = (event: TouchEvent) => {
    const start = this.start
    if (start === null) return
    if (event.cancelable) event.preventDefault()
    const at = spanOf(event.touches)
    if (at === null) return
    this.ratio = at.span / start.span
    const { limits } = this.latest()
    this.show(pinchedDay(start.day, this.ratio, limits, (overshoot) => rubberBand(overshoot, limits.max, GESTURE.rubberBand)), at.x)
  }

  private onEnd = (event: TouchEvent) => {
    if (this.start === null || event.touches.length >= 2) return
    this.start = null
    const direction = pinchStep(this.ratio, BOARD.pinchStep)
    const { target, dayPx } = this.latest()
    const stepTo = direction === null ? null : target(direction)
    const to = stepTo ?? dayPx
    const finish = () => {
      this.settling = null
      this.scroller.style.overflow = ''
      if (direction === null || stepTo === null) return
      const { days, nameColumnPx } = this.latest()
      const at = dayAt(offsetAt(this.x, this.box(), this.scroller.scrollLeft), nameColumnPx, this.width)
      const index = Math.min(days.length - 1, Math.max(0, Math.floor(at)))
      const day = days[index]
      if (day !== undefined) this.pending = { day, fraction: Math.min(1, Math.max(0, at - index)), x: this.x }
      this.latest().onStep(direction)
    }
    if (reducedMotion()) {
      this.show(to)
      finish()
      return
    }
    this.settling = animate(this.width, to, {
      type: 'spring',
      bounce: 0,
      visualDuration: MOTION.uiMs / 1000,
      onUpdate: (width) => {
        this.show(width)
      },
      onComplete: finish,
    })
  }
}

export interface PinchZoom {
  /** Whether the press that just ended was part of a pinch: its tap is not a tap. */
  readonly consumed: () => boolean
}

/**
 * The rows' `--day` on `content`: the drawn `dayPx`, unless a pinch holds it. With `options`, the pinch of a phone's
 * timeline on `scroller` scales it; NULL where a pinch changes nothing (a wide screen).
 */
export function usePinchZoom(
  scroller: HTMLElement | null,
  content: HTMLElement | null,
  dayPx: number,
  options: PinchZoomOptions | null,
): PinchZoom {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  const controller = useRef<PinchZoomController | null>(null)
  const enabled = options !== null
  useLayoutEffect(() => {
    if (scroller === null || content === null || !enabled) return undefined
    const created = new PinchZoomController(scroller, content, () => {
      const current = latest.current
      if (current === null) throw new Error('a pinch with no options')
      return current
    })
    controller.current = created
    return () => {
      created.dispose()
      controller.current = null
    }
  }, [scroller, content, enabled])
  // The drawn width, unless a pinch holds it; a range that changed puts its anchor day back.
  useLayoutEffect(() => {
    if (content === null || controller.current?.busy() === true) return
    content.style.setProperty(DAY_VAR, `${String(dayPx)}px`)
  }, [content, dayPx])
  const days = options?.days
  useLayoutEffect(() => {
    controller.current?.placeAnchor()
  }, [days])
  return {
    consumed: () => controller.current?.consumed() ?? false,
  }
}
