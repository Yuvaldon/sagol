import { BOARD, DOM, GESTURE, MOTION } from '@config'
import { animate } from 'motion/react'
import { useLayoutEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { createVelocityTracker } from './gesture'
import { reducedMotion, swallowNextClick } from './pointer'
import { travelOf } from './swipeRow'

// What a finger moves sideways, with its like on either side: a month among the months (D-556), a day among the days (D-590). It
// follows one to one, with the one that comes next beside it, and on release goes on to it or back. It writes one number to the
// page on every frame, with no render; those beside are drawn only once a finger asks for one. What moves up and down under it
// is another's: whichever way a finger goes first is the way it goes until it lifts.

/** What the track moves by: a number of pixels, positive toward the right (`side-track`). */
const SLIDE = '--slide'
const EASE = [0.2, 0.8, 0.2, 1] as const

/** The room of the track, which the ones beside are drawn by. */
export interface SideRoom {
  readonly height: number
  readonly reserve: number
}

export interface SideTrackEvents {
  /** Whether it may be moved now. */
  readonly rests: () => boolean
  /** Whether what is under the finger keeps one that went `dx` sideways. */
  readonly kept?: (target: EventTarget | null, dx: number) => boolean
  /** The next one came in (1), or the one before (-1). */
  readonly onStep: (step: -1 | 1) => void
  /** What goes with it: how much of the next one is in, from -1 to 1, on every frame, and 0 once it is still. */
  readonly onSlide?: (share: number) => void
  /** A finger moves it, or it is on its way; false once it is still. */
  readonly onMoving?: (moving: boolean) => void
}

export interface SideTrack {
  readonly bindTrack: (element: HTMLElement | null) => void
  readonly bindReserve: (element: HTMLElement | null) => void
  /** The room for those beside, while a finger moves or one comes in; NULL at rest. */
  readonly room: SideRoom | null
}

/** What a finger that moved sideways leaves in sight: the next one, the one before, or the same. */
export type SideStep = -1 | 0 | 1

/** How much of the next one has to come in before a finger that rests leaves it there. */
const COMES_IN = 1 / 3

/**
 * Where a track let go sideways lands (D-556). Months and days run right to left, so a finger moving right brings the next one in. A
 * quick finger goes its way however little it moved, and stays when it turned back; a slow one goes once a third is in.
 */
export function sideLanding(dx: number, width: number, velocity: number): SideStep {
  const way: SideStep = dx > 0 ? 1 : dx < 0 ? -1 : 0
  if (Math.abs(velocity) >= GESTURE.flingPxPerMs) return Math.sign(velocity) === way ? way : 0
  return Math.abs(dx) >= width * COMES_IN ? way : 0
}

/**
 * Whether what a finger went down on keeps it from the day it is in (D-590): a row with a quick answer, the way that uncovers it and
 * both ways once it stands open; a button in what a row opened; and what asks to (`data-side-drag="off"`).
 */
export function rowKeeps(target: EventTarget | null, dx: number): boolean {
  if (!(target instanceof Element)) return false
  if (target.closest(DOM.keepsSideways) !== null) return true
  const row = target.closest<HTMLElement>(DOM.swipes)
  if (row === null) return false
  return row.dataset.swipes === 'open' || travelOf(0, dx, getComputedStyle(row).direction === 'ltr' ? 'ltr' : 'rtl') > 0
}

interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  readonly target: EventTarget | null
  claimed: boolean
}

class Controller {
  private latest: SideTrackEvents = { rests: () => false, onStep: () => undefined }
  private track: HTMLElement | null = null
  private reserve: HTMLElement | null = null
  private press: Press | null = null
  private motion: { readonly stop: () => void } | null = null
  private width = 1
  /** What ends the movement under way at once, as its end would. */
  private arrive: (() => void) | null = null
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)

  private readonly show: (room: SideRoom | null) => void

  constructor(show: (room: SideRoom | null) => void) {
    this.show = show
  }

  follow = (events: SideTrackEvents) => {
    this.latest = events
  }

  bindTrack = (element: HTMLElement | null) => {
    this.track?.removeEventListener('pointerdown', this.onDown, true)
    window.removeEventListener('pointermove', this.onMove)
    window.removeEventListener('pointerup', this.onUp)
    window.removeEventListener('pointercancel', this.onCancel)
    this.motion?.stop()
    this.motion = null
    this.arrive = null
    this.track = element
    if (element === null) return
    element.addEventListener('pointerdown', this.onDown, true)
    window.addEventListener('pointermove', this.onMove)
    window.addEventListener('pointerup', this.onUp)
    window.addEventListener('pointercancel', this.onCancel)
  }

  bindReserve = (element: HTMLElement | null) => {
    this.reserve = element
  }

  private slide(px: number) {
    this.track?.style.setProperty(SLIDE, `${px.toFixed(2)}px`)
    this.latest.onSlide?.(px / this.width)
  }

  private onDown = (event: PointerEvent) => {
    // What is still on its way is there as soon as the next finger lands, so quick swipes each bring one.
    this.arrive?.()
    if (!event.isPrimary) {
      this.release(0)
      return
    }
    if ((event.pointerType === 'mouse' && event.button !== 0) || !this.latest.rests()) return
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, target: event.target, claimed: false }
    this.tracker.reset()
    this.tracker.add(event.timeStamp, event.clientX)
  }

  private onMove = (event: PointerEvent) => {
    const { press, track } = this
    if (press?.pointerId !== event.pointerId || track === null) return
    this.tracker.add(event.timeStamp, event.clientX)
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    if (!press.claimed) {
      // The same moment what moves up and down lets go of it (`claimOf`), or takes it.
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= BOARD.calendar.slopPx) return
      if (Math.abs(dx) <= Math.abs(dy) || this.latest.kept?.(press.target, dx) === true) {
        this.press = null
        return
      }
      press.claimed = true
      try {
        track.setPointerCapture(press.pointerId)
      } catch {
        // A pointer already gone has nothing to keep.
      }
      this.width = Math.max(1, track.clientWidth)
      if (!reducedMotion()) {
        this.show({ height: track.clientHeight, reserve: this.reserve?.offsetHeight ?? 0 })
        this.latest.onMoving?.(true)
      }
    }
    if (!reducedMotion()) this.slide(Math.max(-this.width, Math.min(this.width, dx)))
  }

  private onUp = (event: PointerEvent) => {
    const { press, track } = this
    if (press?.pointerId !== event.pointerId) return
    if (!press.claimed || track === null) {
      this.press = null
      return
    }
    this.tracker.add(event.timeStamp, event.clientX)
    swallowNextClick({ x: event.clientX, y: event.clientY })
    this.release(sideLanding(event.clientX - press.x, track.clientWidth, this.tracker.velocity()), event.clientX - press.x)
  }

  private onCancel = (event: PointerEvent) => {
    if (this.press?.pointerId === event.pointerId) this.release(0)
  }

  /** Lets go of the finger: on to `step`, or back to where it began. */
  private release(step: SideStep, dx = Number.parseFloat(this.track?.style.getPropertyValue(SLIDE) ?? '') || 0) {
    const held = this.press
    this.press = null
    if (held?.claimed !== true || this.track === null) return
    const land = () => {
      this.motion?.stop()
      this.motion = null
      this.arrive = null
      // What came in is drawn in the middle in the same frame as the track returns there, so nothing is seen to move.
      this.slide(0)
      flushSync(() => {
        this.show(null)
        this.latest.onMoving?.(false)
        if (step !== 0) this.latest.onStep(step)
      })
    }
    const { width } = this
    const to = step * width
    if (reducedMotion() || dx === to) {
      land()
      return
    }
    this.arrive = land
    this.motion = animate(Math.max(-width, Math.min(width, dx)), to, {
      duration: MOTION.drawerMs / 1000,
      ease: [...EASE],
      onUpdate: (px) => {
        this.slide(px)
      },
      onComplete: land,
    })
  }
}

export function useSideTrack(events: SideTrackEvents): SideTrack {
  const [room, setRoom] = useState<SideRoom | null>(null)
  const controller = useMemo(() => new Controller(setRoom), [])
  useLayoutEffect(() => {
    controller.follow(events)
  })
  return { bindTrack: controller.bindTrack, bindReserve: controller.bindReserve, room }
}
