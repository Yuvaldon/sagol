import { MOTION } from '@config'
import { animate } from 'motion/react'
import { useCallback, useRef } from 'react'
import { reducedMotion } from '../../patterns/pointer'
import type { OnRow } from './openRow'
import { revealed } from './reveal'

// A row that opens where its end would be behind the bar brings its list up by just enough (D-517, D-519), and never past
// the headings that wait above it. A finger that lands stops it.

/** What the bar and the space over it take at the foot of a list. */
export const BAR_PX = 94
/** The one curve of the system. */
const EASE = [0.2, 0.8, 0.2, 1] as const

/** `list` is what scrolls, asked when a row opens; `linesPx` is how much of its top the headings take. */
export function useComeUp(list: () => HTMLElement | null, linesPx: number): { readonly onRow: OnRow; readonly stop: () => void } {
  const motion = useRef<{ readonly stop: () => void } | null>(null)
  const stop = useCallback(() => {
    motion.current?.stop()
  }, [])
  const onRow: OnRow = ({ opened }) => {
    const element = list()
    if (element === null || opened === null) return
    const { top, height } = revealed(element, opened)
    const from = element.scrollTop
    const over = top + height - (from + element.clientHeight - BAR_PX)
    const to = over > 0 ? Math.min(from + over, top - linesPx) : from
    if (to <= from) return
    stop()
    if (reducedMotion()) {
      element.scrollTop = to
      return
    }
    motion.current = animate(from, to, {
      duration: MOTION.drawerMs / 1000,
      ease: [...EASE],
      onUpdate: (value) => {
        element.scrollTop = value
      },
    })
  }
  return { onRow, stop }
}
