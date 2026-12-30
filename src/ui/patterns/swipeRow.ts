import { rubberBand } from './gesture'

// The state of a swipe row (D-498), apart from the screen: which way a finger is going, how far the row's edge has
// followed it, where it settles when the finger lifts, and which row of the app is open. Only one is open at a time,
// anywhere: opening one closes the one before.

/** How a row came to be open: a finger's swipe, a hovering pointer, or the keyboard reaching one of its squares. */
export type OpenedBy = 'swipe' | 'hover' | 'focus'

/** What a pointer that went down on a row is doing: not decided yet, dragging the row's edge, or scrolling past it. */
export type Axis = 'undecided' | 'sideways' | 'vertical'

/**
 * Decides a pointer's axis once it has moved `slop` px: sideways only while it moves more sideways than up or down,
 * so a scroll that drifts stays a scroll.
 */
export function axisOf(dx: number, dy: number, slop: number): Axis {
  const across = Math.abs(dx)
  const along = Math.abs(dy)
  if (across > slop && across > along) return 'sideways'
  if (along > slop && along >= across) return 'vertical'
  return 'undecided'
}

/**
 * How far the finger has pushed the row's end inward, which is what uncovers the buttons there (D-516): to the right on
 * a right-to-left screen, whose rows end on the left, and to the left on a left-to-right one.
 */
export function travelOf(startX: number, x: number, direction: 'rtl' | 'ltr'): number {
  return direction === 'rtl' ? x - startX : startX - x
}

/** Whether a finger went down so near a side of the screen that the move is the phone's own. */
export function atScreenEdge(x: number, screenPx: number, edgePx: number): boolean {
  return x < edgePx || x > screenPx - edgePx
}

/**
 * How much of the squares the row uncovers: where it started plus the finger's travel, no less than none. Past all of
 * them the row gives `give` of the rest, less and less (D-500); with no give it stops at all of them.
 */
export function offsetOf(base: number, travel: number, width: number, give = 0): number {
  const offset = Math.max(0, base + travel)
  return offset <= width ? offset : width + rubberBand(offset - width, width, give)
}

/** How a release's speed counts (D-500): a fling's least speed, and how long the edge is taken to coast. */
export interface Release {
  readonly velocity: number
  readonly flingPxPerMs: number
  readonly projectionMs: number
}

const STILL: Release = { velocity: 0, flingPxPerMs: Number.POSITIVE_INFINITY, projectionMs: 0 }

/**
 * Where a row settles when the finger lifts. A fling (`release.velocity` px per ms, positive toward open) goes its way
 * however short it was (D-500). Otherwise the edge is taken where it would coast, and a closed row opens once that has
 * passed `lock`, an open one closes once it has come back `lock` from open; anything less springs back.
 */
export function settle(base: number, released: number, width: number, lock: number, release: Release = STILL): 'open' | 'closed' {
  if (width <= 0) return 'closed'
  const { velocity } = release
  if (Math.abs(velocity) >= release.flingPxPerMs) return velocity > 0 ? 'open' : 'closed'
  const offset = released + velocity * release.projectionMs
  if (base < width) return offset >= Math.min(lock, width) ? 'open' : 'closed'
  return offset <= width - Math.min(lock, width) ? 'closed' : 'open'
}

interface Opened {
  readonly id: string
  readonly by: OpenedBy
}

/** The one open row of the app, for each row to follow. */
export interface OpenRowStore {
  readonly openedBy: (id: string) => OpenedBy | null
  readonly open: (id: string, by: OpenedBy) => void
  /** Closes the row if it is the open one; a row that is not open has nothing to close. */
  readonly close: (id: string) => void
  readonly subscribe: (onChange: () => void) => () => void
}

export function createOpenRowStore(): OpenRowStore {
  let current: Opened | null = null
  const listeners = new Set<() => void>()
  const set = (next: Opened | null) => {
    if (current?.id === next?.id && current?.by === next?.by) return
    current = next
    for (const listener of listeners) listener()
  }
  return {
    openedBy: (id) => (current?.id === id ? current.by : null),
    open: (id, by) => {
      set({ id, by })
    },
    close: (id) => {
      if (current?.id === id) set(null)
    },
    subscribe: (onChange) => {
      listeners.add(onChange)
      return () => {
        listeners.delete(onChange)
      }
    },
  }
}
