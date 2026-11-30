import { DOM, GESTURE, MOTION, REDUCED_MOTION_MEDIA_QUERY } from '@config'

// What the surfaces a finger drags share (D-500): which elements keep a finger to themselves, the scroll under the
// finger, the click a drag must not make, and whether the device asks for less motion.

/** Elements that keep a finger to themselves: what is typed into, a slider, or what asks for it. */
export const KEEPS_FINGER = DOM.keepsFinger

export function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
}

/** The nearest element between the finger and `root` that scrolls up and down. */
export function scrollerOf(target: EventTarget | null, root: HTMLElement): HTMLElement | null {
  let element = target instanceof Element ? target : null
  while (element !== null && element !== root) {
    if (element instanceof HTMLElement && element.scrollHeight > element.clientHeight) {
      const { overflowY } = getComputedStyle(element)
      if (overflowY === 'auto' || overflowY === 'scroll') return element
    }
    element = element.parentElement
  }
  return null
}

/** What `claimOf` needs to know of the scroll under the finger. */
export function scrollOf(scroller: HTMLElement | null): { readonly belowTop: boolean; readonly aboveEnd: boolean } {
  return {
    belowTop: scroller !== null && scroller.scrollTop > 0,
    aboveEnd: scroller !== null && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1,
  }
}

/**
 * Stops the click that a drag's release, or a tap that only closed something, would otherwise make: the one click
 * that comes soon, where the finger lifted. Any other click goes through.
 */
export function swallowNextClick(at: { readonly x: number; readonly y: number }): void {
  const swallow = (event: MouseEvent) => {
    if (Math.hypot(event.clientX - at.x, event.clientY - at.y) > GESTURE.slopPx * 2) return
    window.removeEventListener('click', swallow, true)
    event.preventDefault()
    event.stopPropagation()
  }
  window.addEventListener('click', swallow, true)
  window.setTimeout(() => {
    window.removeEventListener('click', swallow, true)
  }, MOTION.uiMs)
}
