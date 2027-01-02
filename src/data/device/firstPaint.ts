// The page in its colors before the app runs (D-581). Written into the page as it is, so it imports nothing and names nothing
// outside itself; `firstPaint.test.ts` runs it alone.

export interface FirstPaint {
  /** Where the device keeps how the app was last shown (`DEVICE_KEYS.appearance`). */
  readonly key: string
  /** The media query of a device that asks for a dark screen. */
  readonly dark: string
  /** The dark set's canvas, for the phone's own bar. */
  readonly canvas: string
}

/** The dark set on the root element where the app would put it: dark was chosen, or nothing was and the device is dark. */
export function paintFirst({ key, dark, canvas }: FirstPaint): void {
  let kept: string | null = null
  try {
    kept = localStorage.getItem(key)
  } catch {
    // No storage: as the device asks.
  }
  if (kept !== 'dark' && (kept === 'light' || !matchMedia(dark).matches)) return
  document.documentElement.dataset.appearance = 'dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', canvas)
}
