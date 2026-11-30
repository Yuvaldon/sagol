import { BOARD, GESTURE, MOTION } from '@config'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { claimOf, createVelocityTracker, rubberBand } from './gesture'
import { KEEPS_FINGER, reducedMotion, scrollOf, scrollerOf, swallowNextClick } from './pointer'

// A drawer that stands in the page at stops, such as the board's day drawer (D-480, D-500): a finger drags it up or
// down from anywhere on it, not only its handle, and its content's scroll keeps what it can scroll (a pull down moves
// the drawer only once the list is at its top). While the finger is down the drawer gives under it, less and less; a
// release past `BOARD.swipePx`, or a flick, moves it one stop, and the stops change by `moveStop`, on the drawer's time.

export interface StopDragOptions {
  /** The drawer has a taller stop. */
  readonly canGrow: boolean
  /** One stop up (1) or down (-1). */
  readonly onStep: (by: 1 | -1) => void
}


/**
 * Changes what the page shows on the drawer's time: what moved slides there, where the browser can, and at once under
 * reduced motion. The elements that move carry a `view-transition-name`.
 */
export function moveStop(update: () => void): void {
  if (reducedMotion() || typeof document.startViewTransition !== 'function') {
    update()
    return
  }
  document.startViewTransition(() => {
    flushSync(update)
  })
}



interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  readonly scroller: HTMLElement | null
  hold: boolean
  claimed: boolean
  claimY: number
  dy: number
}

/** The drawer under a finger, apart from React. */
class StopDragController {
  private press: Press | null = null
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)
  private readonly element: HTMLElement
  private readonly latest: () => StopDragOptions

  constructor(element: HTMLElement, latest: () => StopDragOptions) {
    this.element = element
    this.latest = latest
    element.addEventListener('pointerdown', this.onDown, true)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    element.addEventListener('touchmove', this.onTouchMove, { passive: false })
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    this.element.removeEventListener('touchmove', this.onTouchMove)
  }

  private give(dy: number): number {
    const height = window.innerHeight
    return dy >= 0 ? rubberBand(dy, height, GESTURE.rubberBand) : -rubberBand(-dy, height, GESTURE.rubberBand)
  }

  private onDown = (event: PointerEvent) => {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    if (event.target instanceof Element && event.target.closest(KEEPS_FINGER) !== null) return
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, scroller: scrollerOf(event.target, this.element), hold: false, claimed: false, claimY: 0, dy: 0 }
    this.tracker.reset()
    this.tracker.add(event.timeStamp, event.clientY)
  }

  private onMove = (event: PointerEvent) => {
    const press = this.press
    if (press?.pointerId !== event.pointerId) return
    this.tracker.add(event.timeStamp, event.clientY)
    if (press.claimed) {
      press.dy = event.clientY - press.claimY
      this.element.style.translate = `0 ${this.give(press.dy)}px`
      return
    }
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    const decided = claimOf(dx, dy, GESTURE.slopPx, scrollOf(press.scroller), this.latest().canGrow)
    if (decided === 'release') {
      this.press = null
      return
    }
    press.hold = Math.abs(dy) >= Math.abs(dx)
    if (decided !== 'drawer') return
    press.claimed = true
    press.claimY = event.clientY - dy
    press.dy = dy
    this.element.style.willChange = 'translate'
    try {
      this.element.setPointerCapture(press.pointerId)
    } catch {
      // A pointer already gone has nothing to keep.
    }
  }

  private onUp = (event: PointerEvent) => {
    const press = this.press
    if (press?.pointerId !== event.pointerId) return
    this.press = null
    if (!press.claimed) return
    swallowNextClick({ x: event.clientX, y: event.clientY })
    const { element } = this
    const from = element.style.translate
    element.style.translate = ''
    element.style.willChange = ''
    if (!reducedMotion() && typeof element.animate === 'function' && from !== '') {
      element.animate([{ translate: from }, { translate: '0 0' }], { duration: MOTION.drawerMs, easing: MOTION.easeEnter })
    }
    const velocity = this.tracker.velocity()
    const up = press.dy <= -BOARD.swipePx || velocity <= -GESTURE.flingPxPerMs
    const down = press.dy >= BOARD.swipePx || velocity >= GESTURE.flingPxPerMs
    if (up && !down) this.latest().onStep(1)
    else if (down && !up) this.latest().onStep(-1)
  }

  private onTouchMove = (event: TouchEvent) => {
    const press = this.press
    if (press !== null && (press.claimed || press.hold) && event.cancelable) event.preventDefault()
  }
}


/** Lets a finger move the drawer at `element` between its stops from anywhere on it. */
export function useStopDrag(element: RefObject<HTMLElement | null>, options: StopDragOptions): void {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  useEffect(() => {
    const target = element.current
    if (target === null) return undefined
    const controller = new StopDragController(target, () => latest.current)
    return () => {
      controller.dispose()
    }
  }, [element])
}
