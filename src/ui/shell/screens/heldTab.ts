import { MOTION, SHELL } from '@config'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLongPress, type LongPress } from '../../board/gestures'
import { rowUnder } from './viewUnder'

// A finger held on a tab of the bar (D-566, D-597): what the tab holds opens over it, and the same finger picks one by sliding to it and lifting.
// Lifted where it was held, it leaves them open for a press; lifted anywhere else, it closes them.

export interface HeldTab<Id extends string> {
  readonly open: boolean
  readonly pointed: Id | null
  readonly hold: LongPress
  readonly close: () => void
  readonly pressedOutside: (event: PointerEvent) => void
  readonly bindTab: (element: HTMLElement | null) => void
}

export function useHeldTab<Id extends string>(rows: readonly Id[], onPick: (picked: Id) => void): HeldTab<Id> {
  const [held, setHeld] = useState<'finger' | 'open' | null>(null)
  const [pointed, setPointed] = useState<Id | null>(null)
  const tab = useRef<HTMLElement | null>(null)
  const hold = useLongPress(() => {
    setHeld('finger')
    if ('vibrate' in navigator) navigator.vibrate(MOTION.touchMs)
  })
  const close = useCallback(() => {
    setHeld(null)
    setPointed(null)
  }, [])
  const latest = useRef({ rows, onPick })
  useEffect(() => {
    latest.current = { rows, onPick }
  })
  const sliding = held === 'finger'
  useEffect(() => {
    if (!sliding) return undefined
    const from = (event: PointerEvent) => {
      const box = tab.current?.getBoundingClientRect()
      return box === undefined ? null : { x: event.clientX - box.left - box.width / 2, y: box.top + box.height / 2 - event.clientY }
    }
    const pickedAt = (event: PointerEvent): Id | null => {
      const at = from(event)
      const row = at === null ? null : rowUnder(at.x, at.y, latest.current.rows.length)
      return row === null ? null : (latest.current.rows[row] ?? null)
    }
    const onMove = (event: PointerEvent) => {
      setPointed(pickedAt(event))
    }
    const onUp = (event: PointerEvent) => {
      const at = from(event)
      const picked = pickedAt(event)
      if (picked !== null) {
        close()
        latest.current.onPick(picked)
      } else if (at !== null && Math.hypot(at.x, at.y) <= (tab.current?.offsetWidth ?? 0) / 2 + SHELL.views.stillPx) setHeld('open')
      else close()
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', close)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', close)
    }
  }, [sliding, close])
  const bindTab = useCallback((element: HTMLElement | null) => {
    tab.current = element
  }, [])
  /** When a press outside them closed them. */
  const closedAt = useRef<number | null>(null)
  const pressedOutside = useCallback(
    (event: PointerEvent) => {
      closedAt.current = event.timeStamp
      close()
    },
    [close],
  )
  /** The press on the tab is the one that closed them: it does nothing more. */
  const closes = useRef(false)
  const press: LongPress = {
    ...hold,
    onPointerDown: (event) => {
      closes.current = closedAt.current === event.timeStamp
      hold.onPointerDown(event)
    },
    consumed: () => {
      const closed = closes.current
      closes.current = false
      return hold.consumed() || closed
    },
  }
  return { open: held !== null, pointed, hold: press, close, pressedOutside, bindTab }
}
