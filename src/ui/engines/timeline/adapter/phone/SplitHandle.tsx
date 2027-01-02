import { BOARD, MOTION } from '@config'
import { t } from '@i18n'
import { animate } from 'motion/react'
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { reducedMotion } from '../../../../patterns/pointer'
import { dragged, landed } from '../../core/split'

// The edge between the timeline and its day, and the fine handle on it (D-596). A finger moves it by one number, which the screen wears and
// nobody renders for, and the day stays where it was let go. Arrows move it too.

/** The custom property both sides are measured by. */
export const SHARE = '--day-share'

const LIMITS = BOARD.phone.split

export interface SplitHandleProps {
  /** What wears the number. */
  readonly root: RefObject<HTMLElement | null>
  /** The day beside the board on a phone's side; under it otherwise, and then it can rise to the dates. */
  readonly beside: boolean
  readonly share: number
  readonly onShare: (share: number) => void
  readonly onRaise: () => void
  readonly onClose: () => void
}

interface Held {
  readonly pointerId: number
  readonly at: number
  /** How many pixels one percent is. */
  readonly unit: number
  share: number
}

export function SplitHandle({ root, beside, share, onShare, onRaise, onClose }: SplitHandleProps) {
  const held = useRef<Held | null>(null)
  const settling = useRef<{ readonly stop: () => void } | null>(null)
  useEffect(
    () => () => {
      settling.current?.stop()
    },
    [],
  )
  const wear = (next: number) => root.current?.style.setProperty(SHARE, next.toFixed(2))
  /** Goes on by itself to where it lands, and only then is it so. */
  const settle = (from: number, to: number, done: () => void) => {
    settling.current?.stop()
    if (reducedMotion() || Math.abs(to - from) < 1) {
      wear(to)
      done()
      return
    }
    settling.current = animate(from, to, { duration: MOTION.uiMs / 1000, ease: [0.2, 0.8, 0.2, 1], onUpdate: wear, onComplete: done })
  }
  const along = (event: PointerEvent) => (beside ? event.clientX : event.clientY)
  /** The way the day grows: up, or toward the board's side. */
  const way = () => (beside && root.current !== null && getComputedStyle(root.current).direction === 'rtl' ? 1 : -1)

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const day = event.currentTarget.parentElement
    if (day === null || !event.isPrimary) return
    settling.current?.stop()
    event.currentTarget.setPointerCapture(event.pointerId)
    const size = beside ? day.offsetWidth : day.offsetHeight
    held.current = { pointerId: event.pointerId, at: along(event), unit: size / share, share }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const { current } = held
    if (current?.pointerId !== event.pointerId || current.unit === 0) return
    current.share = dragged(share + ((along(event) - current.at) * way()) / current.unit, LIMITS, !beside)
    wear(current.share)
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const { current } = held
    if (current?.pointerId !== event.pointerId) return
    held.current = null
    const to = landed(current.share, LIMITS, !beside)
    if (to === 'closes') {
      settle(current.share, 0, () => {
        onClose()
        // The next day that opens stands where this one did.
        wear(share)
      })
    } else if (to === 'raises') {
      onRaise()
      wear(share)
    } else {
      settle(current.share, to.share, () => {
        onShare(to.share)
      })
    }
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const grows = beside ? (way() === 1 ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const shrinks = beside ? (way() === 1 ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    if (event.key !== grows && event.key !== shrinks) return
    event.preventDefault()
    const to = Math.min(LIMITS.most, Math.max(LIMITS.least, share + (event.key === grows ? LIMITS.step : -LIMITS.step)))
    settle(share, to, () => {
      onShare(to)
    })
  }
  return (
    <div
      role="separator"
      aria-label={t('board.split')}
      aria-orientation={beside ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(share)}
      aria-valuemin={LIMITS.least}
      aria-valuemax={LIMITS.most}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={`${beside ? 'split-beside' : 'split-under'} group absolute z-4 flex touch-none items-center justify-center outline-none`}
    >
      <span aria-hidden className="split-handle rounded-full bg-text-faint outline-focus outline-offset-2 group-focus-visible:outline-2" />
    </div>
  )
}
