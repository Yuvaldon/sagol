// Motion and gestures (the owner's "מחוות ותנועה" artboard, the handoff's `02`, D-500). The durations and curves
// mirror the theme's motion tokens (`--transition-duration-*`, `--ease-*`) for what script animates: a drawer that a
// finger let go, a drawer or a toast on its way out. Everything a finger drags follows it one to one and settles on
// the standard curve; under reduced motion only opacity changes, in `reducedMs`.

/** How long each kind of motion takes, in milliseconds (the artboard's "משך"). */
export const MOTION = {
  /** A press, a switch. */
  tapMs: 120,
  /** A menu, a row, a segmented control. */
  uiMs: 200,
  /** A drawer, a change of day. */
  drawerMs: 320,
  /** One's own days as they open from everyone's calendar into one's own, and close back (D-592). */
  rollMs: 500,
  /** What leaves quickly: a toast, a menu on its way out. */
  exitMs: 160,
  /** Reduced motion: a short crossfade only. */
  reducedMs: 150,
  /** The touch a phone gives back where it can: a day taken by a held finger. */
  touchMs: 10,
  /** Entering: fast and then slowing (the theme's `--ease-standard`). */
  easeEnter: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  /** Leaving: accelerating out (the theme's `--ease-exit`). */
  easeExit: 'cubic-bezier(0.4, 0, 1, 1)',
} as const

/** The first entry (D-548): how long its emblem takes to a new place, and how long before the way in rises under it. */
export const ENTRY = {
  settleMs: 900,
  riseMs: 1500,
  beatMs: 150,
} as const

/**
 * A finger on a drawer or a swipe row (D-500). A drag starts once the finger has moved `slopPx`, on the axis it moved
 * most. The release speed is measured over the last `velocityWindowMs`; a release faster than `flingPxPerMs` goes on
 * to the next stop in its direction however short it was, and any release lands on the stop nearest to where it would
 * coast in `projectionMs`. Past a limit the surface gives `rubberBand` of the distance, less and less.
 */
export const GESTURE = {
  /** How far down a drawer that floats is pulled, in px, before letting go closes it (D-521). */
  closeAfterPx: 60,
  slopPx: 8,
  velocityWindowMs: 100,
  flingPxPerMs: 0.5,
  projectionMs: 180,
  rubberBand: 0.55,
} as const

/** The reader asked the device for less motion. */
export const REDUCED_MOTION_MEDIA_QUERY = '(prefers-reduced-motion: reduce)'
