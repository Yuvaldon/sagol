import { GESTURE, MOTION } from '@config'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'

// A small control the reader drags anywhere on the screen (D-507). Its place is kept as shares of the room it has, from 0
// to 1 on each axis, not as pixels: so it is always wholly inside the frame, after a turn of the phone, a resize, or
// when its own words change its width. A press is a press until the finger has moved past the slop of every drag here.

export interface Place {
  readonly x: number
  readonly y: number
}

const PLACES_SEPARATOR = ','
const DECIMALS = 4

const within = (share: number): number => Math.min(1, Math.max(0, share))

/** A kept place, or `fallback` where none was kept or it does not read as one. */
export function placeOf(kept: string | null, fallback: Place): Place {
  const parts = kept?.split(PLACES_SEPARATOR) ?? []
  const [x, y] = parts.map((part) => (part.trim() === '' ? Number.NaN : Number(part)))
  if (parts.length !== 2 || x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)) return fallback
  return { x: within(x), y: within(y) }
}

export function placeText({ x, y }: Place): string {
  return [x.toFixed(DECIMALS), y.toFixed(DECIMALS)].join(PLACES_SEPARATOR)
}

interface Box {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
}

/** The place of a control of the size `control`, with its corner at `left` and `top`, in `frame`. */
export function placeAt(corner: { readonly left: number; readonly top: number }, control: Pick<Box, 'width' | 'height'>, frame: Box): Place {
  const share = (offset: number, room: number) => (room <= 0 ? 0 : within(offset / room))
  return {
    x: share(corner.left - frame.left, frame.width - control.width),
    y: share(corner.top - frame.top, frame.height - control.height),
  }
}

const percent = (share: number): string => `${String(share * 100)}%`

/** At share `x` of the frame, minus the same share of itself: 0 is one edge and 1 the other, whatever its size. */
export function placeStyle({ x, y }: Place): CSSProperties {
  return { left: percent(x), top: percent(y), translate: [percent(-x), percent(-y)].join(' ') }
}

export interface Floating {
  readonly style: CSSProperties
  /** On the way down to the control: its own button keeps the press to itself (react-aria), so it never comes back up. */
  readonly onPointerDownCapture: (event: ReactPointerEvent) => void
  /** Whether the press being answered ended a drag, which is no press. Asked once. */
  readonly wasDrag: () => boolean
}

export function useFloating(
  frame: RefObject<HTMLElement | null>,
  control: RefObject<HTMLElement | null>,
  kept: Place,
  onDropped: (place: Place) => void,
): Floating {
  const [dragged, setDragged] = useState<Place | null>(null)
  const drag = useRef(false)
  const forgets = useRef<number | undefined>(undefined)
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  const onPointerDownCapture = (event: ReactPointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || control.current === null) return
    stop.current?.()
    // The drag before this one forgets itself after a moment, which may fall within this one.
    window.clearTimeout(forgets.current)
    drag.current = false
    const start = { x: event.clientX, y: event.clientY }
    const { left, top } = control.current.getBoundingClientRect()
    const grip = { x: start.x - left, y: start.y - top }
    const { pointerId } = event
    let place: Place | null = null
    const move = (at: PointerEvent) => {
      if (at.pointerId !== pointerId || frame.current === null || control.current === null) return
      if (place === null && Math.hypot(at.clientX - start.x, at.clientY - start.y) < GESTURE.slopPx) return
      drag.current = true
      place = placeAt({ left: at.clientX - grip.x, top: at.clientY - grip.y }, control.current.getBoundingClientRect(), frame.current.getBoundingClientRect())
      setDragged(place)
    }
    const end = (at: PointerEvent) => {
      if (at.pointerId !== pointerId) return
      stop.current?.()
      if (place === null) return
      onDropped(place)
      setDragged(null)
      // The press that the release may still make comes at once; a later one, a key's too, is a press.
      forgets.current = window.setTimeout(() => {
        drag.current = false
      }, MOTION.uiMs)
    }
    stop.current = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      stop.current = null
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return {
    style: placeStyle(dragged ?? kept),
    onPointerDownCapture,
    wasDrag: () => {
      const answer = drag.current
      drag.current = false
      return answer
    },
  }
}
