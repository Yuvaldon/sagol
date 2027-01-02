import { GESTURE } from '@config'
import { useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Dialog, Modal } from 'react-aria-components'
import { ModalOverlay } from '../primitives/overlays'
import { DrawerCloseContext } from './drawerClose'
import { useFloats } from './floats'
import { useFocusRecovery } from './focusRecovery'
import { useKeyboardRoom } from './keyboardRoom'
import { useSheetGesture } from './sheetGesture'

// The phone's sheet from the bottom (D-454, D-500): glass over a dimmed screen, at one of its stops. A finger drags it
// from anywhere on it (`sheetGesture`); ✕, the dim layer, Escape and the back button slide it back down before it
// closes. What is open lives in the URL for some callers, whose back button already closes it (D-332).

//
// Where the new board of a phone is on (D-521), every sheet has one shape: it floats 8 px from the sides and the bottom,
// as tall as what it holds, over a screen that is not dimmed, with no stops and no grip.

/** The one height of a sheet that floats. */
const FLOATS = ['above-keyboard'] as const
const NO_STOP = () => undefined

/** What the phone's keyboard hides of the screen: the sheet, and the action at its foot, stand above it (D-545). */
type Room = CSSProperties & Record<'--keyboard', string>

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

export function BottomSheet({ inUrl, onClose, dialog, children, ...given }: BottomSheetProps) {
  const floats = useFloats()
  const { stops, stop, onStop } = floats ? { stops: FLOATS, stop: 0, onStop: NO_STOP } : given
  const room: Room = { '--keyboard': `${String(useKeyboardRoom())}px` }
  const sheet = useRef<HTMLDivElement>(null)
  const { close } = useSheetGesture({ sheet, stops, stop, onStop, onClose, closeAfterPx: floats ? GESTURE.closeAfterPx : undefined })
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
      {...(floats ? { style: room } : {})}
      className={`enter-scrim fixed inset-screen flex items-end justify-center ${floats ? 'float-safe' : 'bg-scrim px-safe'}`}
    >
      <Modal
        ref={sheet}
        {...(floats ? { 'data-floating-sheet': '' } : {})}
        className={`enter-surface flex w-full max-w-drawer flex-col overflow-hidden ${floats ? 'rounded-float bg-surface shadow-float' : 'glass-drawer rounded-t-sheet'} ${stops[stop] ?? ''}`}
      >
        <Dialog ref={dialog} className="flex min-h-none flex-col outline-none">
          <DrawerCloseContext value={close}>{children}</DrawerCloseContext>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
