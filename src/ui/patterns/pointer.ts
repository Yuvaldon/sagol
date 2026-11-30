import { DOM, GESTURE, MOTION, REDUCED_MOTION_MEDIA_QUERY } from '@config'

// What the surfaces a finger drags share (D-500): which elements keep a finger to themselves, the scroll under the
// finger, the click a drag must not make, and whether the device asks for less motion.

/** Elements that keep a finger to themselves: what is typed into, a slider, or what asks for it. */
export const KEEPS_FINGER = DOM.keepsFinger

/**
 * Whether what is under the finger keeps it: an element `KEEPS_FINGER` names, or one that takes every touch gesture
 * itself (`touch-action: none`, such as a drag handle that reorders a list).
 */
export function keepsFinger(target: EventTarget | null, root: HTMLElement): boolean {
  let element = target instanceof Element ? target : null
  if (element !== null && element.closest(KEEPS_FINGER) !== null) return true
  while (element !== null && element !== root) {
    if (getComputedStyle(element).touchAction === 'none') return true
    element = element.parentElement
  }
  return false
}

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

/** The element in `copy` at the place `node` has in `root`. */
function twinOf(root: Element, copy: Element, node: Element): Element | null {
  const path: number[] = []
  let at: Element | null = node
  while (at !== null && at !== root) {
    const parent: Element | null = at.parentElement
    if (parent === null) return null
    path.unshift([...parent.children].indexOf(at))
    at = parent
  }
  let twin: Element | null = copy
  for (const index of path) twin = twin?.children[index] ?? null
  return twin
}

/**
 * Shows a surface leaving after it has already closed (D-500): a still copy of `root` stands where it was, takes no
 * press, is read by nobody, and is removed once the animations `animate` starts on it (and on the copy of `part`) end.
 * The surface itself closes at once, so what the caller, the history and the keyboard see is what they saw before.
 */
export function ghostOut(root: HTMLElement, part: HTMLElement, animate: (copy: HTMLElement, part: HTMLElement) => readonly Animation[]): void {
  if (typeof root.animate !== 'function' || !root.isConnected) return
  const copy = root.cloneNode(true)
  if (!(copy instanceof HTMLElement)) return
  const twin = twinOf(root, copy, part)
  if (!(twin instanceof HTMLElement)) return
  // The copy only leaves: no enter animation of its own, no ids, nothing to read or press.
  for (const element of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    for (const name of [...element.classList]) if (name.startsWith('enter-')) element.classList.remove(name)
    element.removeAttribute('id')
  }
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.dataset.ghost = ''
  root.parentElement?.append(copy)
  const remove = () => {
    copy.remove()
  }
  void Promise.all(animate(copy, twin).map((animation) => animation.finished)).then(remove, remove)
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
