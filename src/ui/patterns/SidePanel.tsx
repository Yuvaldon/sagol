import { MOTION, REDUCED_MOTION_MEDIA_QUERY } from '@config'
import { useOverlayLayer } from '@logic'
import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Dialog } from 'react-aria-components'
import { DrawerCloseContext } from './drawerClose'

// A drawer on a wide screen (D-460, D-491): a side panel on the inline end, the screen's full height, beside what is
// open under it rather than over it. Nothing is dimmed and a press outside does not close it: the board, the list or
// the page stays in reach, and pressing another row puts its own card in the panel. The screen's content gives the
// panel its room while one is open. The panel takes the keyboard when it opens and hands it back when it closes;
// Escape, ✕ and the back button close it, the panel sliding back to its edge first (D-500).

/** The attribute on the root that tells the layout a panel stands on the inline end (`panel-open:` in the theme). */
const OPEN_ATTRIBUTE = 'data-side-panel'
let openPanels = 0
/** The panels open now, the newest last: Escape belongs to the newest. */
const panels: object[] = []

/** Escape on the document while the panel is the newest open, unless something else took the key first. */
function useEscape(onClose: { readonly current: () => void }): void {
  useEffect(() => {
    const self = {}
    panels.push(self)
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || panels.at(-1) !== self) return
      event.preventDefault()
      onClose.current()
    }
    // Bubbling, on the document: whatever handles the key on its way down (a menu, a dialog, a drag) stops it first.
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      panels.splice(panels.indexOf(self), 1)
    }
  }, [onClose])
}

/** Marks the root while at least one panel is open, so the content beside it narrows. */
function usePanelRoom(): void {
  useLayoutEffect(() => {
    openPanels += 1
    document.documentElement.setAttribute(OPEN_ATTRIBUTE, '')
    return () => {
      openPanels -= 1
      if (openPanels === 0) document.documentElement.removeAttribute(OPEN_ATTRIBUTE)
    }
  }, [])
}

/** Gives the keyboard back to what held it before the panel opened, when the panel took it and it is still there. */
function useFocusReturn(panel: { readonly current: HTMLElement | null }): void {
  useLayoutEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const element = panel.current
    return () => {
      const active = document.activeElement
      const inPanel = active === null || active === document.body || (element !== null && element.contains(active))
      if (inPanel && opener !== null && opener.isConnected) opener.focus()
    }
  }, [panel])
}

/**
 * Slides the panel back to the inline end it came from, then closes it; under reduced motion it fades. A caller that
 * keeps the panel gets it back in place.
 */
function slideOut(panel: HTMLElement | null, onClose: () => void): void {
  if (panel === null || typeof panel.animate !== 'function') {
    onClose()
    return
  }
  if (panel.dataset.leaving !== undefined) return
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches
  const edge = getComputedStyle(panel).direction === 'rtl' ? '-100%' : '100%'
  panel.dataset.leaving = ''
  const animation = panel.animate(
    reduced ? [{ opacity: 1 }, { opacity: 0 }] : [{ translate: '0 0', opacity: 1 }, { translate: `${edge} 0`, opacity: 0 }],
    { duration: reduced ? MOTION.reducedMs : MOTION.drawerMs, easing: reduced ? 'linear' : MOTION.easeExit, fill: 'forwards' },
  )
  const leave = () => {
    onClose()
    window.setTimeout(() => {
      if (!panel.isConnected) return
      animation.cancel()
      delete panel.dataset.leaving
    }, MOTION.uiMs)
  }
  void animation.finished.then(leave, leave)
}

export interface SidePanelProps {
  readonly onClose: () => void
  /** What is open lives in the URL, whose panel entry the back button already consumes (D-332): the panel adds none. */
  readonly inUrl: boolean
  /** The panel's own width: as wide as a form, or the whole content for what needs the room (D-092). */
  readonly wide?: boolean
  /** The dialog's surface classes beyond its place. */
  readonly className: string
  readonly children: ReactNode
}

export function SidePanel({ onClose, inUrl, wide = false, className, children }: SidePanelProps) {
  const dialog = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const close = useCallback(() => {
    slideOut(panel.current, onClose)
  }, [onClose])
  const latest = useRef(close)
  useEffect(() => {
    latest.current = close
  }, [close])
  useOverlayLayer(!inUrl, close)
  usePanelRoom()
  useFocusReturn(dialog)
  useEscape(latest)
  return createPortal(
    <div
      ref={panel}
      className={`enter-surface side-panel fixed flex py-sm ${wide ? 'start-sm' : 'w-panel'}`}
    >
      <Dialog ref={dialog} className={`flex min-h-none w-full flex-col overflow-hidden rounded-panel outline-none ${className}`}>
        <DrawerCloseContext value={close}>{children}</DrawerCloseContext>
      </Dialog>
    </div>,
    document.body,
  )
}
