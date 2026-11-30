import { GESTURE, MOTION } from '@config'
import { animate } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { claimOf, createVelocityTracker, rubberBand, snapIndex } from './gesture'
import { KEEPS_FINGER, reducedMotion, scrollOf, scrollerOf, swallowNextClick } from './pointer'

// A phone's bottom sheet under a finger (D-500): it is dragged from anywhere on it, not only its grip. A finger that
// starts on its content hands over to the content's scroll: a pull down moves the sheet only once the content is at
// its top, and a push up grows the sheet while it has a taller stop, then scrolls. Sideways stays with what is under
// the finger (a swipe row, a month). The sheet follows the finger one to one by `translate`, gives less and less past
// its tallest stop, and on release lands by its speed: on the nearest stop to where it would coast, or one stop on for
// a fling, or closed. It settles on a gentle spring that starts at the finger's speed. Every way to close it (✕, the
// dim layer, Escape, the back button, a pull down) slides it back down before it leaves. Under reduced motion it
// follows the finger still, lands at once, and fades out.

/** What the sheet answers to: its stops' height classes, smallest first, and the one it stands at. */
export interface SheetGestureOptions {
  readonly sheet: RefObject<HTMLElement | null>
  readonly stops: readonly string[]
  readonly stop: number
  readonly onStop: (stop: number) => void
  readonly onClose: () => void
}

interface Drag {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  readonly scroller: HTMLElement | null
  /** Holds the page still: the finger goes the drawer's way and nothing under it could scroll that way. */
  hold: boolean
  claimed: boolean
  /** Where the finger was when the sheet took it, and the sheet's height in sight then. */
  claimY: number
  startHeight: number
  /** The natural height at each stop, measured when the sheet took the finger. */
  heights: readonly number[]
  height: number
}




/** The sheet's height at each stop, measured by trying each stop's class in turn. */
function heightsOf(sheet: HTMLElement, stops: readonly string[], current: number): number[] {
  const { height, maxHeight } = sheet.style
  sheet.style.height = ''
  sheet.style.maxHeight = ''
  const heights = stops.map((stop) => {
    sheet.classList.remove(...stops)
    sheet.classList.add(stop)
    return sheet.getBoundingClientRect().height
  })
  sheet.classList.remove(...stops)
  const now = stops[current]
  if (now !== undefined) sheet.classList.add(now)
  sheet.style.height = height
  sheet.style.maxHeight = maxHeight
  return heights
}


/** The sheet's own options, read fresh at each event. */
type Latest = () => Omit<SheetGestureOptions, 'sheet'>

/** Shows the sheet at `height` px in sight, the tallest stop's class on it: lower slides it down, higher grows it. */
function show(element: HTMLElement, height: number, tallest: number, smallest: number): void {
  if (height <= tallest) {
    element.style.height = ''
    element.style.maxHeight = ''
    element.style.translate = `0 ${tallest - height}px`
  } else {
    element.style.maxHeight = 'none'
    element.style.height = `${tallest + rubberBand(height - tallest, window.innerHeight, GESTURE.rubberBand)}px`
    element.style.translate = ''
  }
  // The dim layer fades as the sheet goes below its smallest stop, toward closed.
  const scrim = element.parentElement
  if (scrim !== null) scrim.style.opacity = height >= smallest || smallest <= 0 ? '' : String(Math.max(0, height / smallest))
}

/** Back to what the classes say. */
function rest(element: HTMLElement): void {
  element.style.translate = ''
  element.style.height = ''
  element.style.maxHeight = ''
  element.style.willChange = ''
  if (element.parentElement !== null) element.parentElement.style.opacity = ''
}

/** The sheet under a finger, apart from React: built when the sheet mounts, disposed when it leaves. */
class SheetController {
  private drag: Drag | null = null
  private closing = false
  private disposed = false
  private settling: { readonly stop: () => void } | null = null
  /** The sheet itself changes its stop: no other motion is added. */
  private selfChange = false
  /** The sheet's height at its stop, as last seen. */
  private lastHeight = 0
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)

  private readonly element: HTMLElement
  private readonly latest: Latest

  constructor(element: HTMLElement, latest: Latest) {
    this.element = element
    this.latest = latest
    this.lastHeight = element.getBoundingClientRect().height
    element.addEventListener('pointerdown', this.onDown, true)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    element.addEventListener('touchmove', this.onTouchMove, { passive: false })
  }

  dispose(): void {
    this.disposed = true
    this.settling?.stop()
    this.element.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    this.element.removeEventListener('touchmove', this.onTouchMove)
  }

  /** Every way to close the sheet: it slides back down first. */
  close(): void {
    if (this.closing) return
    const offset = Number.parseFloat(this.element.style.translate.split(' ')[1] ?? '') || 0
    this.slideOut(offset)
  }

  /**
   * The stop changed without a finger (the grip pressed, a form asking for room): the sheet moves there on the drawer's
   * curve, sliding up to a taller stop and shrinking to a smaller one.
   */
  stopChanged(): void {
    const { element } = this
    const now = element.getBoundingClientRect().height
    const before = this.lastHeight
    this.lastHeight = now
    if (typeof element.animate !== 'function' || this.selfChange || this.drag?.claimed === true || this.closing || reducedMotion() || Math.abs(now - before) < 1 || before === 0) return
    const options = { duration: MOTION.drawerMs, easing: MOTION.easeEnter }
    if (now > before) element.animate([{ translate: `0 ${now - before}px` }, { translate: '0 0' }], options)
    else element.animate([{ height: `${before}px`, maxHeight: 'none' }, { height: `${now}px`, maxHeight: 'none' }], options)
  }

  /** Sets the stop from the gesture itself, which already shows it where it is. */
  private setStop(stop: number): void {
    this.selfChange = true
    try {
      flushSync(() => {
        this.latest().onStop(stop)
      })
    } finally {
      this.selfChange = false
    }
  }

  /** The slide out under way, kept until the sheet leaves. */
  private leaving: readonly Animation[] = []

  private leave = () => {
    if (this.disposed) return
    this.latest().onClose()
    // A caller that keeps the sheet (a question asked first) gets it back in place.
    window.setTimeout(() => {
      if (this.disposed) return
      for (const animation of this.leaving) animation.cancel()
      this.leaving = []
      this.closing = false
      rest(this.element)
    }, MOTION.uiMs)
  }

  /** Slides the sheet down from `offset` px below its place, fading the dim layer, then closes it. */
  private slideOut(offset: number): void {
    this.closing = true
    this.settling?.stop()
    const { element } = this
    // Without animations (an old engine, a test's document) the sheet closes at once.
    if (typeof element.animate !== 'function') {
      this.closing = false
      this.latest().onClose()
      return
    }
    const scrim = element.parentElement
    const reduced = reducedMotion()
    const options: KeyframeAnimationOptions = reduced
      ? { duration: MOTION.reducedMs, easing: 'linear', fill: 'forwards' }
      : { duration: MOTION.drawerMs, easing: MOTION.easeExit, fill: 'forwards' }
    const height = element.getBoundingClientRect().height
    const frames = reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ translate: `0 ${offset}px` }, { translate: `0 ${height + offset}px` }]
    const from = scrim === null || scrim.style.opacity === '' ? 1 : Number(scrim.style.opacity)
    const fading = scrim?.animate([{ opacity: from }, { opacity: 0 }], options)
    const sliding = element.animate(frames, options)
    this.leaving = fading === undefined ? [sliding] : [sliding, fading]
    void Promise.all([sliding.finished, fading?.finished]).then(this.leave, this.leave)
  }

  private claim(current: Drag, y: number): void {
    const { element } = this
    const { stops, stop } = this.latest()
    this.settling?.stop()
    current.heights = heightsOf(element, stops, stop)
    current.startHeight = current.heights[stop] ?? element.getBoundingClientRect().height
    current.height = current.startHeight
    current.claimY = y
    current.claimed = true
    // The tallest stop's class stands while the finger is down, so every height up to it is a slide, not a resize.
    const tallest = stops.length - 1
    if (stop !== tallest) this.setStop(tallest)
    element.style.willChange = 'translate'
    this.show(current)
    try {
      element.setPointerCapture(current.pointerId)
    } catch {
      // A pointer already gone has nothing to keep.
    }
  }

  private show(current: Drag, height = current.height): void {
    show(this.element, height, current.heights.at(-1) ?? current.startHeight, current.heights[0] ?? current.startHeight)
  }

  private onDown = (event: PointerEvent) => {
    if (this.closing || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    if (event.target instanceof Element && event.target.closest(KEEPS_FINGER) !== null) return
    this.drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      scroller: scrollerOf(event.target, this.element),
      hold: false,
      claimed: false,
      claimY: 0,
      startHeight: 0,
      heights: [],
      height: 0,
    }
    this.tracker.reset()
    this.tracker.add(event.timeStamp, event.clientY)
  }

  private onMove = (event: PointerEvent) => {
    const current = this.drag
    if (current?.pointerId !== event.pointerId) return
    this.tracker.add(event.timeStamp, event.clientY)
    if (current.claimed) {
      current.height = current.startHeight - (event.clientY - current.claimY)
      this.show(current)
      return
    }
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    const { stops, stop } = this.latest()
    const decided = claimOf(dx, dy, GESTURE.slopPx, scrollOf(current.scroller), stop < stops.length - 1)
    if (decided === 'release') {
      this.drag = null
      return
    }
    current.hold = Math.abs(dy) >= Math.abs(dx)
    if (decided === 'drawer') this.claim(current, event.clientY)
  }

  private onUp = (event: PointerEvent) => {
    const current = this.drag
    if (current?.pointerId !== event.pointerId) return
    this.drag = null
    if (!current.claimed) return
    swallowNextClick({ x: event.clientX, y: event.clientY })
    const growth = -this.tracker.velocity()
    const landing = snapIndex([0, ...current.heights], current.height, growth, GESTURE)
    const tallest = current.heights.at(-1) ?? current.startHeight
    if (landing <= 0) {
      this.slideOut(Math.max(0, tallest - current.height))
      return
    }
    const target = landing - 1
    const finish = () => {
      this.settling = null
      rest(this.element)
      this.setStop(target)
      this.lastHeight = this.element.getBoundingClientRect().height
    }
    if (reducedMotion()) {
      finish()
      return
    }
    this.settling = animate(current.height, current.heights[target] ?? tallest, {
      type: 'spring',
      bounce: 0,
      visualDuration: MOTION.drawerMs / 1000,
      velocity: growth * 1000,
      onUpdate: (height) => {
        this.show(current, height)
      },
      onComplete: finish,
    })
  }

  // The browser scrolls unless the first moves of a touch are held: the sheet holds them only where it takes the
  // finger, or where nothing under it could scroll that way.
  private onTouchMove = (event: TouchEvent) => {
    const current = this.drag
    if (current !== null && (current.claimed || current.hold) && event.cancelable) event.preventDefault()
  }
}

export function useSheetGesture({ sheet, stops, stop, onStop, onClose }: SheetGestureOptions): { readonly close: () => void } {
  const latest = useRef({ stops, stop, onStop, onClose })
  useLayoutEffect(() => {
    latest.current = { stops, stop, onStop, onClose }
  })
  const controller = useRef<SheetController | null>(null)
  useEffect(() => {
    const element = sheet.current
    if (element === null) return undefined
    const created = new SheetController(element, () => latest.current)
    controller.current = created
    return () => {
      created.dispose()
      controller.current = null
    }
  }, [sheet])
  useLayoutEffect(() => {
    controller.current?.stopChanged()
  }, [stop])
  const close = useCallback(() => {
    if (controller.current === null) onClose()
    else controller.current.close()
  }, [onClose])
  return { close }
}
