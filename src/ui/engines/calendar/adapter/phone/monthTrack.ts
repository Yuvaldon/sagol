import { BOARD, GESTURE, MOTION } from '@config'
import { animate } from 'motion/react'
import { useLayoutEffect, useMemo, useState } from 'react'
import { flushSync } from 'react-dom'
import { createVelocityTracker } from '../../../../patterns/gesture'
import { reducedMotion, swallowNextClick } from '../../../../patterns/pointer'
import { sideLanding, type MonthStep } from './place'

// A month under a finger that moves sideways (D-556): it follows one to one, with the month that comes next beside it, and on
// release goes on to it or back. It writes one number to the page on every frame, with no render; the months beside are drawn
// only once a finger asks for one. The day's own movement, up and down, is `daySheet`'s: whichever way a finger goes first is
// the way it goes until it lifts.

/** What the months move by: a number of pixels, positive toward the right. */
const SLIDE = '--slide'
const EASE = [0.2, 0.8, 0.2, 1] as const

/** The room the months share, which the ones beside are drawn by. */
export interface MonthRoom {
  readonly height: number
  readonly reserve: number
}

export interface MonthTrackEvents {
  /** Whether the whole month is in sight, with no day raised over it. */
  readonly rests: () => boolean
  readonly onStep: (step: -1 | 1) => void
}

export interface MonthTrack {
  readonly bindTrack: (element: HTMLElement | null) => void
  readonly bindReserve: (element: HTMLElement | null) => void
  /** The room for the months beside, while a finger moves or one comes in; NULL at rest. */
  readonly room: MonthRoom | null
}

interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  claimed: boolean
}

class Controller {
  private latest: MonthTrackEvents = { rests: () => false, onStep: () => undefined }
  private track: HTMLElement | null = null
  private reserve: HTMLElement | null = null
  private press: Press | null = null
  private motion: { readonly stop: () => void } | null = null
  /** What ends the movement under way at once, as its end would. */
  private arrive: (() => void) | null = null
  private readonly tracker = createVelocityTracker(GESTURE.velocityWindowMs)

  private readonly show: (room: MonthRoom | null) => void

  constructor(show: (room: MonthRoom | null) => void) {
    this.show = show
  }

  follow = (events: MonthTrackEvents) => {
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
  }

  private onDown = (event: PointerEvent) => {
    // A month still on its way is there as soon as the next finger lands, so quick swipes each bring one.
    this.arrive?.()
    if (!event.isPrimary) {
      this.release(0)
      return
    }
    if ((event.pointerType === 'mouse' && event.button !== 0) || !this.latest.rests()) return
    this.press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, claimed: false }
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
      // The same moment the day's own movement lets go of it (`claimOf`), or takes it.
      if (Math.max(Math.abs(dx), Math.abs(dy)) <= BOARD.calendar.slopPx) return
      if (Math.abs(dx) <= Math.abs(dy)) {
        this.press = null
        return
      }
      press.claimed = true
      try {
        track.setPointerCapture(press.pointerId)
      } catch {
        // A pointer already gone has nothing to keep.
      }
      if (!reducedMotion()) this.show({ height: track.clientHeight, reserve: this.reserve?.offsetHeight ?? 0 })
    }
    if (!reducedMotion()) this.slide(Math.max(-track.clientWidth, Math.min(track.clientWidth, dx)))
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

  /** Lets go of the finger: on to `step`, or back to the month it began on. */
  private release(step: MonthStep, dx = Number.parseFloat(this.track?.style.getPropertyValue(SLIDE) ?? '') || 0) {
    const held = this.press
    this.press = null
    if (held?.claimed !== true || this.track === null) return
    const land = () => {
      this.motion?.stop()
      this.motion = null
      this.arrive = null
      // The month that came in is drawn in the middle in the same frame as the track returns there, so nothing is seen to move.
      this.slide(0)
      flushSync(() => {
        this.show(null)
        if (step !== 0) this.latest.onStep(step)
      })
    }
    const width = this.track.clientWidth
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

export function useMonthTrack(events: MonthTrackEvents): MonthTrack {
  const [room, setRoom] = useState<MonthRoom | null>(null)
  const controller = useMemo(() => new Controller(setRoom), [])
  useLayoutEffect(() => {
    controller.follow(events)
  })
  return { bindTrack: controller.bindTrack, bindReserve: controller.bindReserve, room }
}
