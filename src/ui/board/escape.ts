import { useEffect } from 'react'

/** Escape closes a part of the board from anywhere, unless what has the key took it first (a menu, a dialog, a side panel). */
export function useEscape(open: boolean, close: () => void): void {
  useEffect(() => {
    if (!open) return undefined
    // On the window, so whatever handles the key on its way (the fan, a side panel, an overlay) stops it first.
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, close])
}
