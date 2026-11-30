// The math of a finger on a surface (D-500), apart from the screen: how fast it went when it let go, how a surface gives
// past its limit, which stop a release lands on, and whether a drawer takes a finger that starts on its content or
// leaves it to the content's own scroll. Positions are pixels and times milliseconds.

/** Where the finger was, and when. */
interface Sample {
  readonly at: number
  readonly position: number
}

/** The finger's speed along one axis, from the samples of the last `windowMs`. */
export interface VelocityTracker {
  readonly add: (at: number, position: number) => void
  /** Pixels per millisecond, positive toward larger positions; zero with fewer than two samples. */
  readonly velocity: () => number
  readonly reset: () => void
}

export function createVelocityTracker(windowMs: number): VelocityTracker {
  let samples: Sample[] = []
  return {
    add: (at, position) => {
      samples.push({ at, position })
      // Keep one sample older than the window, so a slow last move still has a span to measure.
      while (samples.length > 2 && (samples[1]?.at ?? at) < at - windowMs) samples.shift()
    },
    velocity: () => {
      const first = samples[0]
      const last = samples.at(-1)
      if (first === undefined || last === undefined || last.at <= first.at) return 0
      return (last.position - first.position) / (last.at - first.at)
    },
    reset: () => {
      samples = []
    },
  }
}

/**
 * How far a surface goes when dragged `overshoot` px past its limit: less and less the further it is pulled, never
 * reaching `dimension` (the curve iOS scroll views give at their edge).
 */
export function rubberBand(overshoot: number, dimension: number, factor: number): number {
  if (overshoot <= 0 || dimension <= 0) return 0
  return (1 - 1 / ((overshoot * factor) / dimension + 1)) * dimension
}

export interface SnapOptions {
  /** How long the surface is taken to coast after the release, in milliseconds. */
  readonly projectionMs: number
  /** A release at least this fast, in pixels per millisecond, is a fling. */
  readonly flingPxPerMs: number
}

/**
 * Which of `points` (ascending) a released surface settles on. A fling goes on to the next point in its direction
 * from where it was let go, however close; anything slower lands on the point nearest to where it would coast. Among
 * points at the same place, the release's direction picks.
 */
export function snapIndex(points: readonly number[], position: number, velocity: number, options: SnapOptions): number {
  if (points.length === 0) return -1
  if (Math.abs(velocity) >= options.flingPxPerMs) {
    if (velocity > 0) {
      const next = points.findIndex((point) => point > position)
      return next === -1 ? points.length - 1 : next
    }
    const below = points.findLastIndex((point) => point < position)
    return below === -1 ? 0 : below
  }
  const projected = position + velocity * options.projectionMs
  let best = 0
  points.forEach((point, index) => {
    if (Math.abs(point - projected) < Math.abs((points[best] ?? point) - projected)) best = index
  })
  // Stops at the same place (a drawer whose content is shorter than its half stop is as tall at both) are one place:
  // the release's direction picks among them, as a fling does, so how fast it was never decides which stop it names.
  const at = points[best]
  if (velocity > 0) return points.findLastIndex((point) => point === at)
  if (velocity < 0) return points.findIndex((point) => point === at)
  return best
}

/** What a drawer may do with the content under the finger: scroll it up, scroll it down. */
export interface ContentScroll {
  /** The content is scrolled away from its top. */
  readonly belowTop: boolean
  /** The content has more under what is in sight. */
  readonly aboveEnd: boolean
}

/** What a drawer does with a finger that moved `dx`, `dy` from where it went down, before it has taken it. */
export type Claim = 'wait' | 'drawer' | 'release'

/**
 * Whether a drawer takes a finger. Sideways is never the drawer's (a swipe row, a month). Down is the drawer's once
 * its content is at the top; up is the drawer's while it can grow, else the content's while it can scroll. Until the
 * finger passes `slop` the drawer only holds the page still where nothing could scroll that way anyway.
 */
export function claimOf(dx: number, dy: number, slop: number, scroll: ContentScroll, canGrow: boolean): Claim {
  if (dx === 0 && dy === 0) return 'wait'
  if (Math.abs(dx) > Math.abs(dy)) return Math.abs(dx) > slop ? 'release' : 'wait'
  if (dy > 0 && scroll.belowTop) return 'release'
  if (dy < 0 && !canGrow && scroll.aboveEnd) return 'release'
  return Math.abs(dy) > slop ? 'drawer' : 'wait'
}
