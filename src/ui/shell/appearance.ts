import { PWA } from '@config'
import { Appearance } from '@contracts'
import { useDeviceAppearance, useKnownAppearance } from '@logic'
import { useEffect } from 'react'
import { useDeviceIsDark } from '../patterns/media'

// The appearance on the root element, where the theme reads it (D-181). The page opens in it before the app runs (D-581), so
// nothing takes it off: what is seen before a soldier is known stays as the page opened.

const THEME_COLOR_META = 'meta[name="theme-color"]'
const CANVAS_PROPERTY = '--color-canvas'

/** The workspace: as the soldier chose, and the device's until they do. */
export function useAppliedAppearance(): void {
  useRoot(useKnownAppearance())
}

/** For a screen with no soldier yet: as this device last showed the app. */
export function useEntryAppearance(): void {
  useRoot(useDeviceAppearance())
}

/** Runs `after` once the browser is done with its own loading line, which takes the color of the bar (D-583). */
function onceOpen(after: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const wait = () => {
    timer = setTimeout(after, PWA.openingMs)
  }
  if (document.readyState === 'complete') wait()
  else window.addEventListener('load', wait, { once: true })
  return () => {
    window.removeEventListener('load', wait)
    clearTimeout(timer)
  }
}

let opened = false

function useRoot(appearance: Appearance): void {
  const deviceIsDark = useDeviceIsDark()
  const dark = appearance === Appearance.enum.dark || (appearance === Appearance.enum.system && deviceIsDark)
  useEffect(() => {
    const root = document.documentElement
    if (dark) root.dataset.appearance = Appearance.enum.dark
    else delete root.dataset.appearance
    // The browser's bar and the installed app's status bar follow the canvas (D-182), the light one only once the app is open.
    const follow = () => {
      const themeColor = document.querySelector<HTMLMetaElement>(THEME_COLOR_META)
      if (themeColor) themeColor.content = getComputedStyle(root).getPropertyValue(CANVAS_PROPERTY).trim()
    }
    if (dark || opened) {
      follow()
      return undefined
    }
    return onceOpen(() => {
      opened = true
      follow()
    })
  }, [dark])
}
