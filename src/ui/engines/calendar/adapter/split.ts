import { snapIndex, type SnapOptions } from '../../../patterns/gesture'

// The calendar's split (D-501, the owner's Samsung Calendar): one number, the day panel's height above the room the
// tab bar keeps, moves the month and the panel together. The month takes what the panel leaves, so the grid's height
// and the panel's never move apart. Closed is 0; open is `openHeight`. Pure: pixels and pixels per millisecond.

/** What the split is measured in: the board's height under its head, the tab bar's room, the month's least height. */
export interface SplitFrame {
  /** The calendar's height, under the board's head. */
  readonly height: number
  /** The room the floating tab bar takes at the bottom: the panel reaches under it, the month stops above it. */
  readonly reserve: number
  /** The month's height with every week one touch high: the open month never cuts a week. */
  readonly monthMin: number
}

/** The panel's height above the reserve when the split is open: `share` of the room, never squeezing a week. */
export function openHeight(frame: SplitFrame, share: number): number {
  const room = Math.max(0, frame.height - frame.reserve)
  return Math.max(0, Math.min(Math.round(room * share), room - frame.monthMin))
}

/** The month's height and the panel's at `progress`, the panel's height above the reserve. */
export function coupled(progress: number, frame: SplitFrame): { readonly month: number; readonly panel: number } {
  const room = Math.max(0, frame.height - frame.reserve)
  const shown = Math.min(room, Math.max(0, progress))
  // Under the tab bar the panel grows with its first pixels, so nothing is drawn under the bar while it is closed.
  return { month: room - shown, panel: shown + Math.min(shown, frame.reserve) }
}

/**
 * Where a finger that moved `dy` from where it took the open panel puts it: down one to one, to closed at most; up past
 * the open height it gives less and less (`give`, the rubber band of D-500).
 */
export function draggedProgress(open: number, dy: number, give: (overshoot: number) => number): number {
  if (dy >= 0) return Math.max(0, open - dy)
  return open + give(-dy)
}

/**
 * Whether a released panel stays open: it lands where it would coast, and a fling down closes it however short
 * (`snapIndex`, D-500). `velocity` is the finger's, positive downward.
 */
export function staysOpen(open: number, progress: number, velocity: number, options: SnapOptions): boolean {
  if (open <= 0) return false
  return snapIndex([0, open], progress, -velocity, options) === 1
}
