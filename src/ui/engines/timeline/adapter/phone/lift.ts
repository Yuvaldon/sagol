import { DOM, MOTION } from '@config'
import type { SoldierId } from '@contracts'
import { animate } from 'motion/react'
import { useEffect, useState } from 'react'
import { reducedMotion } from '../../../../patterns/pointer'

// A row pressed on the gantt stays in sight while its drawer is open (D-521): one the drawer would cover comes up above it,
// and goes back when the drawer closes.

const EASE = [0.2, 0.8, 0.2, 1] as const
/** The air between the row and the drawer under it. */
const AIR_PX = 12
/** How many frames a drawer has to appear in; on a wide screen none that floats does. */
const WAIT_FRAMES = 60

function slide(scroller: HTMLElement, to: number): void {
  if (reducedMotion()) {
    scroller.scrollTop = to
    return
  }
  animate(scroller.scrollTop, to, {
    duration: MOTION.drawerMs / 1000,
    ease: [...EASE],
    onUpdate: (value) => {
      scroller.scrollTop = value
    },
  })
}

/**
 * Brings the row of `soldier` above the drawer that opened for it; NULL when none is open. Answers how much room the list
 * needs at its end for that, in pixels.
 */
export function useLift(scroller: HTMLElement | null, soldier: SoldierId | null): number {
  const [room, setRoom] = useState(0)
  useEffect(() => {
    if (scroller === null || soldier === null) return undefined
    const from = scroller.scrollTop
    let lifted = 0
    let frame = 0
    const rise = (sheet: HTMLElement) => {
      const row = scroller.querySelector<HTMLElement>(`[data-soldier="${soldier}"]`)
      if (row === null) return
      const box = row.getBoundingClientRect()
      const head = scroller.getBoundingClientRect().top + box.height
      // Where the drawer stands once it has risen, not where its rise has brought it.
      const line = window.innerHeight - sheet.offsetHeight - AIR_PX * 2
      // A drawer that takes nearly all of the screen leaves the row nowhere to be.
      if (line - box.height < head) return
      const over = box.bottom + scroller.scrollTop - (from + lifted) - line
      if (over <= 0) return
      lifted += over
      setRoom(lifted)
      requestAnimationFrame(() => {
        slide(scroller, from + lifted)
      })
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry?.target instanceof HTMLElement) rise(entry.target)
    })
    // The drawer comes a moment after the press.
    let waited = 0
    const find = () => {
      const sheet = document.querySelector<HTMLElement>(DOM.floatingSheet)
      waited += 1
      if (sheet !== null) observer.observe(sheet)
      else if (waited < WAIT_FRAMES) frame = requestAnimationFrame(find)
    }
    find()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      if (lifted === 0) return
      slide(scroller, from)
      window.setTimeout(() => {
        setRoom(0)
      }, MOTION.drawerMs)
    }
  }, [scroller, soldier])
  return room
}
