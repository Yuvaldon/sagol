import { useRef, type ReactNode, type RefObject } from 'react'
import { Dialog, Modal } from 'react-aria-components'
import { ModalOverlay } from '../primitives/overlays'
import { DrawerCloseContext } from './drawerClose'
import { useFocusRecovery } from './focusRecovery'
import { useSheetGesture } from './sheetGesture'

// The phone's sheet from the bottom (D-454, D-500): glass over a dimmed screen, at one of its stops. A finger drags it
// from anywhere on it (`sheetGesture`); ✕, the dim layer, Escape and the back button slide it back down before it
// closes. What is open lives in the URL for some callers, whose back button already closes it (D-332).

export interface BottomSheetProps {
  readonly inUrl: boolean
  readonly onClose: () => void
  /** The height class of each stop, smallest first. */
  readonly stops: readonly string[]
  readonly stop: number
  readonly onStop: (stop: number) => void
  /** The dialog, for the keyboard to come back to. */
  readonly dialog: RefObject<HTMLElement | null>
  readonly children: ReactNode
}

export function BottomSheet({ inUrl, onClose, stops, stop, onStop, dialog, children }: BottomSheetProps) {
  const sheet = useRef<HTMLDivElement>(null)
  const { close } = useSheetGesture({ sheet, stops, stop, onStop, onClose })
  // The keyboard stays in the drawer when the button that held it answered and left (approve, reopen, edit).
  useFocusRecovery(dialog, close)
  return (
    <ModalOverlay
      inUrl={inUrl}
      isOpen
      isDismissable
      onOpenChange={(open) => {
        if (!open) close()
      }}
      className="enter-scrim fixed inset-screen flex items-end justify-center bg-scrim px-safe"
    >
      <Modal
        ref={sheet}
        className={`enter-surface glass-drawer flex w-full max-w-drawer flex-col overflow-hidden rounded-t-sheet ${stops[stop] ?? ''}`}
      >
        <Dialog ref={dialog} className="flex min-h-none flex-col outline-none">
          <DrawerCloseContext value={close}>{children}</DrawerCloseContext>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
