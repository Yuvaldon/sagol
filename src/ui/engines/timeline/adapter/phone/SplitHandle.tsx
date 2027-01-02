import { BOARD, MOTION } from '@config'
import { t } from '@i18n'
import { animate } from 'motion/react'
import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { reducedMotion } from '../../../../patterns/pointer'
import { dragged, landed } from '../../core/split'
import { SPLITTING } from './sight'

// The edge between the timeline and its day, and the fine handle on it (D-596). Under a finger the day only slides: nothing is laid out
// again and nothing renders until it is let go, and then both sides take their places once. It stays where it was let go. Arrows move it too.

/** The custom property both sides are measured by. */
export const SHARE = '--day-share'
/** How far the day is from its place under a finger, in pixels. */
const SHIFT = '--day-shift'
/** A finger that moved less than this only touched it. */
const STILL_PX = 3

const { upright: UPRIGHT, sideways: SIDEWAYS, step: STEP } = BOARD.phone.split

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
  moves: boolean
}

export function SplitHandle({ root, beside, share, onShare, onRaise, onClose }: SplitHandleProps) {
  const limits = beside ? SIDEWAYS : UPRIGHT
  const held = useRef<Held | null>(null)
  const settling = useRef<{ readonly stop: () => void } | null>(null)
  useEffect(
    () => () => {
      settling.current?.stop()
    },
    [],
  )
  /** `pixels` more of the day than it has. */
  const shift = (pixels: number) => {
    root.current?.toggleAttribute(SPLITTING, true)
    root.current?.style.setProperty(SHIFT, `${(pixels * way()).toFixed(1)}px`)
  }
  const rest = (at: number) => {
    root.current?.style.setProperty(SHARE, at.toFixed(2))
    root.current?.style.removeProperty(SHIFT)
    root.current?.toggleAttribute(SPLITTING, false)
  }
  /** Goes on by itself to where it lands, and only then is it so. */
  const settle = (unit: number, from: number, to: number, done: () => void) => {
    settling.current?.stop()
    if (reducedMotion() || Math.abs(to - from) < 1) {
      done()
      return
    }
    settling.current = animate(from, to, {
      duration: MOTION.uiMs / 1000,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (at) => {
        shift((at - share) * unit)
      },
      onComplete: done,
    })
  }
  const stands = (at: number) => () => {
    rest(at)
    onShare(at)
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
    held.current = { pointerId: event.pointerId, at: along(event), unit: size / share, share, moves: false }
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const { current } = held
    if (current?.pointerId !== event.pointerId || current.unit === 0) return
    const moved = (along(event) - current.at) * way()
    if (!current.moves && Math.abs(moved) < STILL_PX) return
    current.moves = true
    current.share = dragged(share + moved / current.unit, limits, !beside)
    shift((current.share - share) * current.unit)
  }
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const { current } = held
    if (current?.pointerId !== event.pointerId) return
    held.current = null
    if (!current.moves) return
    const to = landed(current.share, limits, !beside)
    if (to === 'closes') {
      settle(current.unit, current.share, 0, () => {
        onClose()
        // The next day that opens stands where this one did.
        rest(share)
      })
    } else if (to === 'raises') {
      // It rises from where the finger left it.
      rest(current.share)
      onRaise()
      rest(share)
    } else settle(current.unit, current.share, to.share, stands(to.share))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const grows = beside ? (way() === 1 ? 'ArrowRight' : 'ArrowLeft') : 'ArrowUp'
    const shrinks = beside ? (way() === 1 ? 'ArrowLeft' : 'ArrowRight') : 'ArrowDown'
    if (event.key !== grows && event.key !== shrinks) return
    event.preventDefault()
    const to = Math.min(limits.most, Math.max(limits.least, share + (event.key === grows ? STEP : -STEP)))
    stands(to)()
  }
  return (
    <div
      role="separator"
      aria-label={t('board.split')}
      aria-orientation={beside ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(share)}
      aria-valuemin={limits.least}
      aria-valuemax={limits.most}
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
