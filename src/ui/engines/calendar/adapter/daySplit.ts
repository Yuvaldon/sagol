import { DOM, GESTURE, MOTION } from '@config'
import { animate } from 'motion/react'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { claimOf, createVelocityTracker, rubberBand } from '../../../patterns/gesture'
import { keepsFinger, reducedMotion, scrollOf, scrollerOf, swallowNextClick } from '../../../patterns/pointer'
import { coupled, draggedProgress, openHeight, staysOpen, type SplitFrame } from './split'

// The calendar's split under a finger and a tap (D-501): the month and the day panel are moved by one number, the
// panel's height (`split`), written to both elements' heights on every frame with no render. A tap opens it on a
// spring as Samsung Calendar does, the grid shrinking while the panel grows; a finger on the panel's body drags both
// one to one, with D-500's hand-over to the panel's list; a release lands open or closed by its speed, on the D-500
// spring that starts at the finger's speed. Under reduced motion the panel only fades.

/** The parts the split moves, and the one it measures the tab bar's room by. */
export interface SplitParts {
  readonly root: RefObject<HTMLElement | null>
  readonly month: RefObject<HTMLElement | null>
  readonly panel: RefObject<HTMLElement | null>
  readonly reserve: RefObject<HTMLElement | null>
}

export interface SplitOptions {
  readonly open: boolean
  /** The share of the room the open panel takes (`BOARD.daySplit`). */
  readonly share: number
  /** The month's weeks: the open month keeps each one a touch high. */
  readonly weeks: number
  /** A finger closed the split. */
  readonly onClose: () => void
  /** The split came to rest, open or closed. */
  readonly onRest: (open: boolean) => void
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

function px(value: string): number {
  return Number.parseFloat(value) || 0
}

class DaySplitController {
  private progress = 0
  /** The frame a motion or a drag is measured in once, at its start: nothing is read from the page on its frames. */
  private held: SplitFrame | null = null
  private open: boolean
  private motion: { readonly stop: () => void } | null = null
  private fade: Animation | null = null
  private press: Press | null = null
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)
  private readonly observer: ResizeObserver
  private readonly root: HTMLElement
  private readonly month: HTMLElement
  private readonly panel: HTMLElement
  private readonly reserve: HTMLElement
  private readonly latest: () => SplitOptions

  constructor(parts: { readonly root: HTMLElement; readonly month: HTMLElement; readonly panel: HTMLElement; readonly reserve: HTMLElement }, latest: () => SplitOptions) {
    this.root = parts.root
    this.month = parts.month
    this.panel = parts.panel
    this.reserve = parts.reserve
    this.latest = latest
    this.open = latest().open
    this.apply(this.open ? this.openHeight() : 0)
    this.observer = new ResizeObserver(() => {
      this.relayout()
    })
    this.observer.observe(this.root)
    this.panel.addEventListener('pointerdown', this.onDown, true)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onUp)
    this.panel.addEventListener('touchmove', this.onTouchMove, { passive: false })
  }

  dispose(): void {
    this.motion?.stop()
    this.fade?.cancel()
    this.observer.disconnect()
    this.panel.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onUp)
    this.panel.removeEventListener('touchmove', this.onTouchMove)
  }

  /** The caller opened or closed the split: it moves there, the month and the panel together. */
  setOpen(open: boolean): void {
    if (open === this.open) return
    this.open = open
    this.press = null
    this.moveTo(open ? this.openHeight() : 0, 0)
  }

  /** The room or the weeks changed: a split at rest takes its new place at once. */
  relayout(): void {
    if (this.motion !== null || this.fade !== null || this.press?.claimed === true) return
    this.apply(this.open ? this.openHeight() : 0)
  }

  private frame(): SplitFrame {
    if (this.held !== null) return this.held
    const grid = this.month.querySelector<HTMLElement>(DOM.calendarWeeks)
    const style = getComputedStyle(this.month)
    const touch = px(getComputedStyle(this.root).getPropertyValue('--spacing-touch'))
    const rows = grid?.childElementCount ?? this.latest().weeks
    const gap = grid === null ? 0 : px(getComputedStyle(grid).rowGap)
    const head = grid?.previousElementSibling instanceof HTMLElement ? grid.previousElementSibling.offsetHeight : 0
    const monthMin = head + rows * touch + Math.max(0, rows - 1) * gap + px(style.paddingTop) + px(style.paddingBottom)
    return { height: this.root.clientHeight, reserve: this.reserve.offsetHeight, monthMin }
  }

  private openHeight(): number {
    return openHeight(this.frame(), this.latest().share)
  }

  /** One number for both: the month's height and the panel's. */
  private apply(progress: number): void {
    this.progress = progress
    const frame = this.frame()
    const { month, panel } = coupled(progress, frame)
    this.month.style.height = `${String(month)}px`
    this.panel.style.height = `${String(panel)}px`
    // A month shorter than its weeks (the give past the open height, a short screen) keeps the selected week in sight.
    const chosen = this.month.querySelector<HTMLElement>(DOM.selectedDay)
    if (chosen !== null && month < frame.monthMin) {
      this.month.scrollTop = Math.max(0, chosen.offsetTop + chosen.offsetHeight - this.month.clientHeight)
    } else if (this.month.scrollTop !== 0) {
      this.month.scrollTop = 0
    }
  }

  /** Moves the split to `target` on the D-500 spring, from `velocity` (px/s of the panel's height). */
  private moveTo(target: number, velocity: number): void {
    this.motion?.stop()
    this.motion = null
    this.fade?.cancel()
    this.fade = null
    this.held = null
    if (reducedMotion() || typeof this.panel.animate !== 'function') {
      this.crossfade(target)
      return
    }
    const opening = target > this.progress
    this.held = this.frame()
    this.motion = animate(this.progress, target, {
      type: 'spring',
      bounce: 0,
      visualDuration: (opening ? MOTION.drawerMs : MOTION.uiMs) / 1000,
      velocity,
      onUpdate: (value) => {
        this.apply(value)
      },
      onComplete: () => {
        this.motion = null
        this.held = null
        this.apply(target)
        this.latest().onRest(target > 0)
      },
    })
  }

  /** Reduced motion: the split takes its place at once, and the panel fades in, or out before it goes. */
  private crossfade(target: number): void {
    const options = { duration: MOTION.reducedMs, easing: 'linear' }
    if (target > 0) {
      this.apply(target)
      if (typeof this.panel.animate === 'function') this.panel.animate([{ opacity: 0 }, { opacity: 1 }], options)
      this.latest().onRest(true)
      return
    }
    if (typeof this.panel.animate !== 'function') {
      this.apply(0)
      this.latest().onRest(false)
      return
    }
    const fade = this.panel.animate([{ opacity: 1 }, { opacity: 0 }], { ...options, fill: 'forwards' })
    this.fade = fade
    void fade.finished.then(
      () => {
        if (this.fade !== fade) return
        this.fade = null
        this.apply(0)
        fade.cancel()
        this.latest().onRest(false)
      },
      () => undefined,
    )
  }

  private give(overshoot: number): number {
    return rubberBand(overshoot, window.innerHeight, GESTURE.rubberBand)
  }

  private onDown = (event: PointerEvent) => {
    if (!this.open || !event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
    if (keepsFinger(event.target, this.panel)) return
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, scroller: scrollerOf(event.target, this.panel), hold: false, claimed: false, claimY: 0, dy: 0 }
    this.tracker.reset()
    this.tracker.add(event.timeStamp, event.clientY)
  }

  private onMove = (event: PointerEvent) => {
    const press = this.press
    if (press?.pointerId !== event.pointerId) return
    this.tracker.add(event.timeStamp, event.clientY)
    if (press.claimed) {
      press.dy = event.clientY - press.claimY
      this.apply(draggedProgress(this.openHeight(), press.dy, (overshoot) => this.give(overshoot)))
      return
    }
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    // The split has one stop: up is the list's while it scrolls, and only gives when it does not.
    const decided = claimOf(dx, dy, GESTURE.slopPx, scrollOf(press.scroller), false)
    if (decided === 'release') {
      this.press = null
      return
    }
    press.hold = Math.abs(dy) >= Math.abs(dx)
    if (decided !== 'drawer') return
    this.motion?.stop()
    this.motion = null
    this.held = this.frame()
    press.claimed = true
    press.claimY = event.clientY - dy
    press.dy = dy
    try {
      this.panel.setPointerCapture(press.pointerId)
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
    const velocity = this.tracker.velocity()
    const open = this.openHeight()
    this.held = null
    // The panel's height moves against the finger: down shrinks it.
    if (staysOpen(open, this.progress, velocity, GESTURE)) {
      this.moveTo(open, -velocity * 1000)
      return
    }
    this.open = false
    this.moveTo(0, -velocity * 1000)
    this.latest().onClose()
  }

  // The browser scrolls unless the first moves of a touch are held: held only where the split takes the finger, or
  // where nothing under it could scroll that way (D-500).
  private onTouchMove = (event: TouchEvent) => {
    const press = this.press
    if (press !== null && (press.claimed || press.hold) && event.cancelable) event.preventDefault()
  }
}

/** Moves the month and the day panel at `parts` as one, open or closed (D-501). */
export function useDaySplit(parts: SplitParts, options: SplitOptions): void {
  const latest = useRef(options)
  useLayoutEffect(() => {
    latest.current = options
  })
  const controller = useRef<DaySplitController | null>(null)
  const { root, month, panel, reserve } = parts
  useLayoutEffect(() => {
    if (root.current === null || month.current === null || panel.current === null || reserve.current === null) return undefined
    const created = new DaySplitController(
      { root: root.current, month: month.current, panel: panel.current, reserve: reserve.current },
      () => latest.current,
    )
    controller.current = created
    return () => {
      created.dispose()
      controller.current = null
    }
  }, [root, month, panel, reserve])
  const { open, weeks } = options
  useLayoutEffect(() => {
    controller.current?.setOpen(open)
  }, [open])
  useLayoutEffect(() => {
    controller.current?.relayout()
  }, [weeks])
}
