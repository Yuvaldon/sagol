import type { Locator, Page } from '@playwright/test'

// Fingers through the browser's own touch input (CDP), a frame apart, as a person's are: the page scrolls, snaps and
// stops by itself, and only what a real touch starts happens.

const FRAME_MS = 16

export interface Point {
  readonly x: number
  readonly y: number
}

/** Each step names where every finger is; `hold` waits before the fingers leave, so the release has no speed. */
export async function fingers(page: Page, steps: readonly (readonly Point[])[], { hold = 0 }: { readonly hold?: number } = {}) {
  const [start, ...moves] = steps
  if (start === undefined) return
  const session = await page.context().newCDPSession(page)
  const points = (step: readonly Point[]) => step.map((point, id) => ({ ...point, id }))
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(start) })
  for (const step of moves) {
    await page.waitForTimeout(FRAME_MS)
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(step) })
  }
  if (hold > 0) await page.waitForTimeout(hold)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
}

/**
 * How high each control is to a finger: its own height, or that of the unseen room around one that is drawn lower (D-546). A
 * switch or a box hides its input inside its label, and the label is what a finger presses.
 */
export function touchHeights(controls: Locator): Promise<number[]> {
  return controls.evaluateAll((elements) =>
    elements
      // A control whose parent is clipped out of sight (`sr-only`: react-aria's dismiss button of a dialog) is for a screen
      // reader only, and no finger reaches it.
      .filter((element) => element.parentElement === null || getComputedStyle(element.parentElement).clipPath !== 'inset(50%)')
      .map((element) => {
        const pressed = element.closest('label') ?? element
        const room = getComputedStyle(pressed, '::before')
        const around = room.content !== 'none' && room.position === 'absolute' && room.pointerEvents !== 'none' ? Number.parseFloat(room.height) : 0
        return Math.max(pressed.getBoundingClientRect().height, Number.isNaN(around) ? 0 : around)
      }),
  )
}

/** One finger from `from` to `to`. */
export async function drag(page: Page, from: Point, to: Point, { steps = 12, hold = 0 }: { readonly steps?: number; readonly hold?: number } = {}) {
  await fingers(
    page,
    Array.from({ length: steps + 1 }, (_, step) => [{ x: from.x + ((to.x - from.x) * step) / steps, y: from.y + ((to.y - from.y) * step) / steps }]),
    { hold },
  )
}

/** Two fingers around `at`, from `from` pixels apart to `to`. */
export async function pinch(page: Page, at: Point, from: number, to: number, steps = 14) {
  await fingers(
    page,
    Array.from({ length: steps + 1 }, (_, step) => {
      const half = (from + ((to - from) * step) / steps) / 2
      return [
        { x: at.x - half, y: at.y },
        { x: at.x + half, y: at.y },
      ]
    }),
    { hold: 60 },
  )
}
