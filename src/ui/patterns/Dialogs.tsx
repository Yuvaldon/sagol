import { t, type I18nKey } from '@i18n'
import type { ReactNode } from 'react'
import { Dialog, Heading, Modal } from 'react-aria-components'
import { ModalOverlay } from '../primitives/overlays'
import { Button } from '../primitives/Button'

// A small dialog over a drawer, always with a way out. A destructive question says what it means in
// its body and uses a named action (D-088).

const OVERLAY = 'enter-scrim fixed inset-screen flex items-center justify-center bg-scrim p-lg'
// The surface is as tall as its content, up to the screen; past it the content scrolls, and the title and the actions
// stay in sight (D-278).
const SURFACE = 'enter-dialog glass-menu flex max-h-full w-full max-w-sheet flex-col overflow-hidden rounded-panel p-lg'
const BODY = 'flex min-h-none flex-col gap-md outline-none'
const CONTENT = 'flex min-h-none flex-col gap-md overflow-y-auto'

export interface SmallDialogProps {
  readonly titleKey: I18nKey
  readonly hintKey?: I18nKey
  readonly confirmKey: I18nKey
  readonly isPending: boolean
  readonly onConfirm: () => void
  readonly onCancel: () => void
  readonly children?: ReactNode
  readonly role?: 'dialog' | 'alertdialog'
  /** A step that takes something away (archiving, a rejection): its button is never the primary color (D-461). */
  readonly tone?: 'danger'
}

export function SmallDialog({
  titleKey,
  hintKey,
  confirmKey,
  isPending,
  onConfirm,
  onCancel,
  children,
  role = 'dialog',
  tone,
}: SmallDialogProps) {
  return (
    <ModalOverlay
      isOpen
      isDismissable={role === 'dialog'}
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
      className={OVERLAY}
    >
      <Modal className={SURFACE}>
        <Dialog role={role} className={BODY}>
          <Heading slot="title" className="text-body font-bold">
            {t(titleKey)}
          </Heading>
          <div className={CONTENT}>
            {hintKey === undefined ? null : <p className="text-name text-text-muted">{t(hintKey)}</p>}
            {children}
          </div>
          <div className="flex flex-wrap justify-end gap-sm">
            <Button onPress={onCancel}>{t('common.cancel')}</Button>
            <Button variant={tone === 'danger' ? 'danger' : 'primary'} isDisabled={isPending} onPress={onConfirm}>
              {t(confirmKey)}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

/** What someone wrote, to be read: it stands until it is answered, and nothing but its button puts it away. */
export function ReadDialog({ title, body, confirmKey, onConfirm }: { readonly title: string; readonly body: string; readonly confirmKey: I18nKey; readonly onConfirm: () => void }) {
  return (
    <ModalOverlay isOpen isKeyboardDismissDisabled className={OVERLAY}>
      <Modal className={SURFACE}>
        <Dialog className={BODY}>
          <Heading slot="title" className="text-small font-bold text-text-muted">
            {title}
          </Heading>
          <p className={`${CONTENT} text-heading whitespace-pre-line`}>{body}</p>
          <Button variant="wide" onPress={onConfirm}>
            {t(confirmKey)}
          </Button>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

export interface InfoDialogProps {
  readonly titleKey: I18nKey
  readonly hintKey: I18nKey
  readonly onClose: () => void
}

/** A dialog that only tells something: one way out. */
export function InfoDialog({ titleKey, hintKey, onClose }: InfoDialogProps) {
  return (
    <ModalOverlay
      isOpen
      isDismissable
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      className={OVERLAY}
    >
      <Modal className={SURFACE}>
        <Dialog className={BODY}>
          <Heading slot="title" className="text-body font-bold">
            {t(titleKey)}
          </Heading>
          <p className={`${CONTENT} text-name text-text-muted`}>{t(hintKey)}</p>
          <div className="flex justify-end">
            <Button variant="primary" onPress={onClose}>
              {t('common.close')}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
