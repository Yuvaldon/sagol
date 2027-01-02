import { ChevronDown } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { Button as AriaButton, Dialog, Modal } from 'react-aria-components'
import { ModalOverlay } from '../primitives/overlays'
import { useKeyboardRoom } from './keyboardRoom'

// The parts of a small form (D-544, D-585): the surface it is written on, the line that says whom it is for, and the round button
// that sends it. A request, a change of one and a message to the people are all made of them.

const CHEVRON = 17

type Room = CSSProperties & Record<'--keyboard' | '--keyboard-closed', string>

/** The surface a form is written on, above the keyboard. */
export function FormSheet({ label, onClose, children }: { readonly label: string; readonly onClose: () => void; readonly children: ReactNode }) {
  const keyboard = useKeyboardRoom()
  const room: Room = { '--keyboard': `${String(keyboard)}px`, '--keyboard-closed': keyboard === 0 ? '1' : '0' }
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={(shown) => {
        if (!shown) onClose()
      }}
      style={room}
      className="enter-scrim over-keyboard fixed inset-screen flex items-end justify-center bg-scrim px-sm"
    >
      <Modal className="enter-surface above-keyboard flex w-full max-w-drawer flex-col overflow-hidden rounded-notices bg-surface shadow-float">
        <Dialog aria-label={label} className="flex min-h-none flex-col overflow-y-auto p-md outline-none">
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

export interface WhomLineProps {
  /** Said while nobody is chosen. */
  readonly ask: string
  /** Before the names: "עבור", "אל"; NULL where the names say it all. */
  readonly before: string | null
  /** Who is chosen, in words; NULL for nobody. */
  readonly names: string | null
  /** Lists the people in the form's own place. */
  readonly onPress: () => void
}

/** Whom it is for, one line of text above the words. */
export function WhomLine({ ask, before, names, onPress }: WhomLineProps) {
  return (
    <AriaButton
      onPress={onPress}
      className="flex h-bar min-w-none cursor-pointer items-center gap-xs self-start rounded-full px-md text-input text-text outline-focus outline-offset-2 data-focus-visible:outline-2"
    >
      {names === null ? (
        <span className="font-semibold text-text-muted">{ask}</span>
      ) : (
        <>
          {before === null ? null : <span className="shrink-0 font-semibold text-text-muted">{before}</span>}
          <span className="min-w-none truncate font-bold">{names}</span>
        </>
      )}
      <ChevronDown aria-hidden size={CHEVRON} className="shrink-0 text-text-muted" />
    </AriaButton>
  )
}

/** The one button of a form: round, at its foot. */
export function RoundSend({ label, isDisabled, children }: { readonly label: string; readonly isDisabled: boolean; readonly children: ReactNode }) {
  return (
    <AriaButton
      type="submit"
      aria-label={label}
      isDisabled={isDisabled}
      className="inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action outline-focus outline-offset-2 data-disabled:bg-inner data-disabled:text-text-faint data-focus-visible:outline-2"
    >
      {children}
    </AriaButton>
  )
}
