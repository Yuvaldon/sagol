import { t } from '@i18n'
import type { RefObject } from 'react'
import { Dialog, Heading } from 'react-aria-components'
import { Popover } from '../primitives/overlays'
import { NoticeCards } from './NoticeCards'

// The notifications of a wide screen (D-523): a small window under the bell. The bell, a press outside or Escape closes
// it, and a card closes it and goes.

const UNDER_PX = 8

interface WindowProps {
  readonly bell: RefObject<HTMLElement | null>
  readonly open: boolean
  readonly onOpen: (open: boolean) => void
}

export function NoticesWindow({ bell, open, onOpen }: WindowProps) {
  return (
    <Popover
      triggerRef={bell}
      isOpen={open}
      onOpenChange={onOpen}
      placement="bottom end"
      offset={UNDER_PX}
      className="w-notices rounded-notices border border-line overflow-hidden bg-canvas shadow-menu"
    >
      <Dialog className="flex max-h-sheet-height flex-col gap-snug overflow-y-auto px-md pt-lg pb-md outline-none">
        <Heading slot="title" level={2} className="px-md text-day font-bold">
          {t('me.notificationsTitle')}
        </Heading>
        <NoticeCards
          onGo={() => {
            onOpen(false)
          }}
        />
      </Dialog>
    </Popover>
  )
}
