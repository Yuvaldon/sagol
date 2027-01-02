import { BOARD, DOM, MOTION } from '@config'
import type { CalendarDate } from '@contracts'
import { animate } from 'motion/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from '../../../../patterns/pointer'
import { countAt, countThatFits, dayWidth, leadFor, pinchedWidth, restIndex, settledIndex, type DayCounts } from '../../core/fit'

// What a phone's timeline shows of its days (D-511, G2 and G3): `count` whole days from `lead`, always filling the room
// between the names and the edge of the screen. The browser scrolls and stops on a whole day by itself (`board-days`),
// one way at a time and never past as many days as are in sight (D-561);
// this keeps the day in sight when anything else moves: the names' column, the screen turned, more days read on either
// side, two fingers. A day's width is one CSS variable, so none of it renders.

/** Worn by what holds the board and its day, while a finger moves the edge between them (D-596). */
export const SPLITTING = 'data-splitting'
export const splits = (element: HTMLElement): boolean => element.closest(`[${SPLITTING}]`) !== null

/** The CSS variables every place on the board is made of. */
export const DAY = '--day'
export const NAMES = '--names'
/** From this width of a day there is room for the month beside the first of it. */
const WIDE_PX = 28
/** What ends a scroll or a pinch is no press. */
const AFTER_SCROLL_MS = 100
const AFTER_PINCH_MS = 400
/** A finger that moved this far has chosen its way: along the days, or along the names. */
const CHOSEN_PX = 4
/** Two places closer than this are one. */
const NEAR_PX = 1

export interface Sight {
  readonly lead: CalendarDate
  readonly count: number
}

export interface SightOptions {
  readonly days: readonly CalendarDate[]
  /** The names' column, in pixels. */
  readonly namesPx: number
  /** How many days were asked for; fewer show where they do not fit. */
  readonly wanted: number
  /** The day the reader is on: the one chosen, or today. */
  readonly on: CalendarDate
  /** The fewest and the most days in sight, however far two fingers go. */
  readonly counts: DayCounts
  /** The first day to show when the board opens. */
  readonly opening: CalendarDate
  /** The days in sight changed, while a finger or a scroll moves them. */
  readonly onSight: (sight: Sight) => void
  /** The days in sight came to rest. */
  readonly onRest: (sight: Sight) => void
  /** A pinch settled on another number of days. */
  readonly onCount: (count: number) => void
}

interface Pinch {
  readonly span: number
  readonly startPx: number
  /** The day under the fingers, with its fraction, and their place from the names. */
  readonly day: number
  place: number
}

interface Touched {
  readonly span: number
  readonly x: number
}

function touched(touches: TouchList): Touched | null {
  const a = touches.item(0)
  const b = touches.item(1)
  if (a === null || b === null) return null
  return { span: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2 }
}

/** The way a finger moves the board, until it rests again. */
type Axis = 'days' | 'names'

export class SightController {
  private lead: CalendarDate | null = null
  private count = 0
  private dayPx = 0
  private pinch: Pinch | null = null
  private settling: { readonly stop: () => void } | null = null
  private fingers = 0
  /** Where the one finger on the board came down; NULL once its way is chosen. */
  private down: { readonly x: number; readonly y: number } | null = null
  /** The days in sight last told of while two fingers are down. */
  private told = 0
  /** The room is only lent, until the edge of the day beside it rests. */
  private lent = false
  private restTimer: ReturnType<typeof setTimeout> | undefined
  private restFrame = 0
  private scrolledAt = Number.NEGATIVE_INFINITY
  private pinchedAt = Number.NEGATIVE_INFINITY
  /** Where the board last stood: by its own move, or as a scroll left it. */
  private stood = { left: 0, top: 0 }

  private readonly scroller: HTMLElement
  private readonly latest: () => SightOptions

  constructor(scroller: HTMLElement, latest: () => SightOptions) {
    this.scroller = scroller
    this.latest = latest
    scroller.addEventListener('scroll', this.onScroll, { passive: true })
    scroller.addEventListener('touchstart', this.onTouchStart, { passive: true })
    scroller.addEventListener('touchmove', this.onTouchMove, { passive: false })
    scroller.addEventListener('touchend', this.onTouchEnd)
    scroller.addEventListener('touchcancel', this.onTouchEnd)
  }

  dispose(): void {
    clearTimeout(this.restTimer)
    cancelAnimationFrame(this.restFrame)
    this.settling?.stop()
    this.scroller.removeEventListener('scroll', this.onScroll)
    this.scroller.removeEventListener('touchstart', this.onTouchStart)
    this.scroller.removeEventListener('touchmove', this.onTouchMove)
    this.scroller.removeEventListener('touchend', this.onTouchEnd)
    this.scroller.removeEventListener('touchcancel', this.onTouchEnd)
  }

  /** Whether the press that just ended was the end of a scroll or of a pinch. */
  consumed(): boolean {
    const now = performance.now()
    return this.pinch !== null || this.settling !== null || now - this.scrolledAt < AFTER_SCROLL_MS || now - this.pinchedAt < AFTER_PINCH_MS
  }

  /** The room, the names or the days changed: as many whole days as asked for and fit, from the same first day. */
  layout(): void {
    const { wanted, counts, opening, namesPx } = this.latest()
    this.scroller.style.setProperty(NAMES, `${String(namesPx)}px`)
    if (this.pinch !== null || this.settling !== null) return
    if (splits(this.scroller)) {
      this.lent = true
      return
    }
    const free = this.free()
    if (free <= 0) return
    const index = this.lent && this.lead !== null ? this.indexOf(this.lead) : null
    this.lent = false
    if (index !== null) {
      // The days it has go on to the width their new room gives them.
      this.scroller.toggleAttribute('data-pinched', true)
      this.settle(countThatFits(wanted, free, counts), index, 0, false)
      return
    }
    this.count = countThatFits(wanted, free, counts)
    this.wear(dayWidth(this.count, free))
    this.place(this.lead ?? opening)
  }

  /** Another number of days, asked for in the options: the first day in sight stays, and the others open or close after it; the day the reader is on is never dropped. */
  show(wanted: number): void {
    const { days, counts, on } = this.latest()
    const at = this.lead === null ? -1 : days.indexOf(this.lead)
    const count = countThatFits(wanted, this.free(), counts)
    if (at < 0 || this.pinch !== null || count === this.count) return
    this.settling?.stop()
    this.scroller.toggleAttribute('data-pinched', true)
    const kept = days.indexOf(on)
    this.settle(count, leadFor(at, { from: this.count, to: count }, kept < 0 ? null : kept, days.length), 0)
  }

  /** Shows the days from `day`, or from the nearest day that leaves the last ones whole. */
  go(day: CalendarDate, smoothly: boolean): void {
    this.settling?.stop()
    this.settling = null
    const { days } = this.latest()
    const [first] = days
    const last = days.at(-1)
    if (first === undefined || last === undefined || day < first || day > last) {
      // Not read yet: it is the first day in sight once it is.
      this.lead = day
      return
    }
    const index = this.indexOf(day)
    if (index === null) return
    if (!smoothly || reducedMotion()) {
      this.place(day)
      return
    }
    this.scroller.scrollTo({ left: this.signed(index * this.dayPx), behavior: 'smooth' })
  }

  private free(): number {
    return this.scroller.clientWidth - this.latest().namesPx
  }

  private rtl(): boolean {
    return getComputedStyle(this.scroller).direction === 'rtl'
  }

  /** `scrollLeft` runs from 0 down in a right-to-left scroller. */
  private signed(offset: number): number {
    return this.rtl() ? -offset : offset
  }

  private offset(): number {
    return Math.max(0, this.signed(this.scroller.scrollLeft))
  }

  /** The board's own move: its scroll is no finger's, so it takes no press away. */
  private move(offset: number): void {
    this.scroller.scrollLeft = this.signed(offset)
    this.stood = { left: this.scroller.scrollLeft, top: this.scroller.scrollTop }
  }

  private indexOf(day: CalendarDate): number | null {
    const { days } = this.latest()
    const at = days.findIndex((held) => held >= day)
    if (days.length === 0) return null
    return Math.min(at < 0 ? days.length : at, Math.max(0, days.length - this.count))
  }

  private wear(dayPx: number): void {
    this.dayPx = dayPx
    this.scroller.style.setProperty(DAY, `${String(dayPx)}px`)
    this.scroller.toggleAttribute('data-wide', dayPx >= WIDE_PX)
  }

  private place(day: CalendarDate): void {
    const index = this.indexOf(day)
    if (index === null) return
    this.move(index * this.dayPx)
    this.see(index)
    this.rested()
  }

  /** Notes the first day in sight; whoever asked hears of a change. */
  private see(index: number): void {
    const { days, onSight } = this.latest()
    const lead = days[index]
    if (lead === undefined || lead === this.lead) return
    this.lead = lead
    onSight({ lead, count: this.count })
  }

  private rested(): void {
    if (this.lead !== null) this.latest().onRest({ lead: this.lead, count: this.count })
  }

  private onScroll = () => {
    const { scrollLeft: left, scrollTop: top } = this.scroller
    // The board moves itself when more days are read or its width changes; what the browser then tells of is no scroll.
    if (Math.abs(left - this.stood.left) > NEAR_PX || Math.abs(top - this.stood.top) > NEAR_PX) this.scrolledAt = performance.now()
    this.stood = { left, top }
    if (this.pinch !== null || this.settling !== null || this.dayPx === 0) return
    this.see(restIndex(this.offset(), this.dayPx, this.latest().days.length, this.count))
    this.calm()
  }

  /** The browser stops on a whole day by itself; if it ever rests between two, the board goes to the nearer one. */
  private calm(): void {
    clearTimeout(this.restTimer)
    cancelAnimationFrame(this.restFrame)
    const from = this.scroller.scrollLeft
    // A busy page hears late of a glide: only the next frame says where the board is. While it still moves it is not at rest,
    // and where the swipe stops stands (D-561).
    this.restTimer = setTimeout(() => {
      this.restFrame = requestAnimationFrame(() => {
        this.rest(from)
      })
    }, BOARD.phone.restMs)
  }

  private rest(from: number): void {
    if (this.fingers > 0 || this.pinch !== null || this.settling !== null) return
    if (Math.abs(this.scroller.scrollLeft - from) > NEAR_PX) {
      this.calm()
      return
    }
    this.keepTo(null)
    this.fence(null)
    const offset = this.offset()
    const to = restIndex(offset, this.dayPx, this.latest().days.length, this.count) * this.dayPx
    if (Math.abs(offset - to) > NEAR_PX) this.scroller.scrollTo({ left: this.signed(to), behavior: 'smooth' })
    this.rested()
  }

  private placeOf(x: number): number {
    const box = this.scroller.getBoundingClientRect()
    return (this.rtl() ? box.right - x : x - box.left) - this.latest().namesPx
  }

  /** One finger moves the board one way (D-561): what it did not choose stands still until the board rests. */
  private keepTo(axis: Axis | null): void {
    this.down = null
    if (axis === null) this.scroller.removeAttribute('data-moves')
    else this.scroller.setAttribute('data-moves', axis)
  }

  /** The two days no swipe from `index` goes past, as many as are in sight on either side; the browser's own glide stops there. */
  private fence(index: number | null): void {
    const posts = this.scroller.querySelectorAll<HTMLElement>(DOM.fence)
    for (const [side, post] of posts.entries()) {
      const at = index === null ? -1 : index + (side === 0 ? -this.count : this.count)
      post.hidden = at < 0 || at > this.latest().days.length - this.count
      if (!post.hidden) post.style.insetInlineStart = `calc(var(${NAMES}) + var(${DAY}) * ${String(at)})`
    }
  }

  private onTouchStart = (event: TouchEvent) => {
    this.fingers = event.touches.length
    const [first] = event.touches
    if (event.touches.length === 1 && first !== undefined && this.dayPx > 0) {
      // The names move with the list alone: a finger on them never moves the days.
      this.keepTo(this.placeOf(first.clientX) < 0 ? 'names' : null)
      if (!this.scroller.hasAttribute('data-moves')) this.down = { x: first.clientX, y: first.clientY }
      this.fence(restIndex(this.offset(), this.dayPx, this.latest().days.length, this.count))
    }
    if (event.touches.length !== 2) return
    this.keepTo(null)
    this.fence(null)
    const at = touched(event.touches)
    if (at === null || at.span === 0 || this.dayPx === 0) return
    this.settling?.stop()
    this.settling = null
    const place = this.placeOf(at.x)
    this.pinch = { span: at.span, startPx: this.dayPx, day: (place + this.offset()) / this.dayPx, place }
    this.told = this.count
    this.scroller.toggleAttribute('data-pinched', true)
  }

  private onTouchMove = (event: TouchEvent) => {
    const { pinch, down } = this
    const [first] = event.touches
    if (down !== null && first !== undefined) {
      const [across, along] = [Math.abs(first.clientX - down.x), Math.abs(first.clientY - down.y)]
      if (Math.max(across, along) >= CHOSEN_PX) this.keepTo(across > along ? 'days' : 'names')
    }
    if (pinch === null || event.touches.length < 2) return
    if (event.cancelable) event.preventDefault()
    const at = touched(event.touches)
    if (at === null) return
    pinch.place = this.placeOf(at.x)
    this.wear(pinchedWidth(pinch.startPx, at.span / pinch.span, this.free(), this.latest().counts))
    this.move(Math.max(0, pinch.day * this.dayPx - pinch.place))
    // Whoever names the range names the one the fingers would leave now (D-563).
    const { counts, onSight } = this.latest()
    const count = countAt(this.dayPx, this.free(), counts)
    if (count === this.told || this.lead === null) return
    this.told = count
    onSight({ lead: this.lead, count })
  }

  private onTouchEnd = (event: TouchEvent) => {
    this.fingers = event.touches.length
    const { pinch } = this
    if (pinch === null) {
      this.calm()
      return
    }
    if (event.touches.length >= 2) return
    this.pinch = null
    this.pinchedAt = performance.now()
    this.settle(countAt(this.dayPx, this.free(), this.latest().counts), pinch.day, pinch.place)
  }

  /** The width settles so that `count` whole days fill the room; `day`, with its fraction, stays `place` pixels from the names. `asked`: the number is the reader's. */
  private settle(count: number, day: number, place: number, asked = true): void {
    const from = this.dayPx
    this.count = count
    const to = dayWidth(count, this.free())
    const index = settledIndex(day, place, to, this.latest().days.length, this.count)
    const start = this.offset()
    const show = (share: number) => {
      this.wear(from + (to - from) * share)
      this.move(start + (index * to - start) * share)
    }
    const finish = () => {
      this.settling = null
      // The room may have changed on the way: the phone turned, or the names found another width.
      const settled = dayWidth(count, this.free())
      this.wear(settled)
      this.move(index * settled)
      this.scroller.toggleAttribute('data-pinched', false)
      this.see(index)
      if (asked) this.latest().onCount(this.count)
      this.rested()
    }
    if (reducedMotion()) {
      finish()
      return
    }
    this.settling = animate(0, 1, { duration: MOTION.drawerMs / 1000, ease: [0.2, 0.8, 0.2, 1], onUpdate: show, onComplete: finish })
  }
}

export interface SightHandle {
  readonly consumed: () => boolean
  readonly go: (day: CalendarDate, smoothly: boolean) => void
}

/** Keeps `options.wanted` whole days of `options.days` in sight on `scroller`. */
export function useSight(scroller: HTMLElement | null, options: SightOptions): SightHandle {
  const latest = useRef(options)
  const controller = useRef<SightController | null>(null)
  useLayoutEffect(() => {
    latest.current = options
  })
  useLayoutEffect(() => {
    if (scroller === null) return undefined
    const created = new SightController(scroller, () => latest.current)
    controller.current = created
    const observer = new ResizeObserver(() => {
      created.layout()
    })
    observer.observe(scroller)
    return () => {
      observer.disconnect()
      created.dispose()
      controller.current = null
    }
  }, [scroller])
  const { days, namesPx, wanted } = options
  useLayoutEffect(() => {
    controller.current?.show(wanted)
  }, [wanted])
  // Before the browser paints: a wider column of names, or days read on either side, never move the day in sight.
  useLayoutEffect(() => {
    controller.current?.layout()
  }, [scroller, days, namesPx])
  const [handle] = useState<SightHandle>(() => ({
    consumed: () => controller.current?.consumed() ?? false,
    go: (day, smoothly) => controller.current?.go(day, smoothly),
  }))
  return handle
}
