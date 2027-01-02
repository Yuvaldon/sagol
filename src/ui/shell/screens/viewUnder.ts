import { SHELL } from '@config'

/** Which of `count` rows over the board's tab a finger points at (D-566), from the lowest; NULL for none. `x` and `y` are how far it is from the tab's middle, `y` upward. */
export function rowUnder(x: number, y: number, count: number): number | null {
  const { firstPx, stepPx, fingerPx, asidePx } = SHELL.views
  const row = Math.round((y + fingerPx - firstPx) / stepPx)
  return Math.abs(x) > asidePx || row < 0 || row >= count ? null : row
}
