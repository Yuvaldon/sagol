import { MOTION } from '@config'
import { useOverlayLayer } from '@logic'
import { animate } from 'motion/react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { reducedMotion } from '../../patterns/pointer'

// A row that opens in its place and comes up to the top of the page (D-547), and goes back to where it was when it folds. One is
// open at a time: another that opens takes its place without the page jumping under the finger. The phone's back folds it.

/** The one curve of the system. */
const EASE = [0.2, 0.8, 0.2, 1] as const

interface Change {
  readonly row: HTMLElement
  /** How far from the top of the page the row stood as it was pressed. */
  readonly at: number
  readonly opens: boolean
}

/** Puts the page at a place of its own. */
function put(page: HTMLElement, top: number): void {
  page.scrollTop = top
}

const topIn = (page: HTMLElement, row: HTMLElement) => row.getBoundingClientRect().top - page.getBoundingClientRect().top

export interface InPlace {
  readonly open: string | null
  /** `row` is the whole row, what it opens included. */
  readonly toggle: (id: string, row: HTMLElement) => void
}

/** `page` is what scrolls. */
export function useInPlace(page: HTMLElement | null): InPlace {
  const [open, setOpen] = useState<string | null>(null)
  const [change, setChange] = useState<Change | null>(null)
  const motion = useRef<{ readonly stop: () => void } | null>(null)
  const opened = useRef<Change | null>(null)

  const fold = useCallback(() => {
    const from = opened.current
    opened.current = null
    setOpen(null)
    if (from !== null) setChange({ ...from, opens: false })
  }, [])
  useOverlayLayer(open !== null, fold)

  const toggle = useCallback(
    (id: string, row: HTMLElement) => {
      if (open === id) {
        fold()
        return
      }
      const next: Change = { row, at: page === null ? 0 : topIn(page, row), opens: true }
      opened.current = next
      setOpen(id)
      setChange(next)
    },
    [open, page, fold],
  )

  // A finger that lands on the page stops it.
  useEffect(() => {
    if (page === null) return undefined
    const stop = () => {
      motion.current?.stop()
    }
    page.addEventListener('pointerdown', stop)
    page.addEventListener('wheel', stop, { passive: true })
    return () => {
      page.removeEventListener('pointerdown', stop)
      page.removeEventListener('wheel', stop)
    }
  }, [page])

  useLayoutEffect(() => {
    if (page === null || change === null || !change.row.isConnected) return
    const { row, at, opens } = change
    motion.current?.stop()
    // The one that was open above it is gone: the row stays under the finger.
    if (opens) put(page, page.scrollTop + topIn(page, row) - at)
    const from = page.scrollTop
    const to = Math.max(0, from + topIn(page, row) - (opens ? 0 : at))
    if (reducedMotion()) {
      put(page, to)
      return
    }
    motion.current = animate(0, 1, {
      duration: MOTION.drawerMs / 1000,
      ease: [...EASE],
      onUpdate: (share) => {
        put(page, from + (to - from) * share)
      },
      // What it opens reaches its height as this ends, and until then the page may have been too short.
      onComplete: () => {
        requestAnimationFrame(() => {
          put(page, to)
        })
      },
    })
  }, [change, page])

  return { open, toggle }
}
