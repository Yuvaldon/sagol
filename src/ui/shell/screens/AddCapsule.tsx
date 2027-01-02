import { SHELL } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useRequestForm, type NewLeaveDraft } from '@logic'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { NewRequest } from '../../modules/leaves/request/NewRequest'
import { formatDate } from '../../patterns/dates'
import { useNotices } from '../notices'

// The capsule that adds a request on the chosen day (D-536), as a phone's own calendar adds an event: a press puts the
// cursor in the request's own form (D-544), which holds the days, and the soldier, that are chosen on the board.

const PLUS = 24

export interface AddCapsuleProps {
  /** The day it adds on. */
  readonly day: CalendarDate
  /** What the form starts with. */
  readonly draft: NewLeaveDraft
  readonly className: string
}

export function AddCapsule({ day, draft, className }: AddCapsuleProps) {
  const form = useRequestForm()
  const notices = useNotices()
  const [writing, setWriting] = useState(false)
  if (form === null) return null
  const close = () => {
    setWriting(false)
  }
  return (
    <>
      <AriaButton
        onPress={() => {
          setWriting(true)
        }}
        className={`${className} glass-bar pointer-events-auto flex cursor-pointer items-center justify-between gap-md overflow-hidden rounded-full ps-xl pe-md text-start text-body text-text-muted outline-focus outline-offset-2 data-focus-visible:outline-2`}
      >
        <span className="min-w-none truncate tabular-nums">{[t('screens.addOn'), formatDate(day, 'dayMonth')].join('')}</span>
        <Plus aria-hidden size={PLUS} strokeWidth={SHELL.tabStroke.action} className="shrink-0 text-action-solid" />
      </AriaButton>
      {writing ? (
        <NewRequest
          form={form}
          draft={draft}
          onClose={close}
          onSent={() => {
            notices.say(t('request.sent'))
            close()
          }}
        />
      ) : null}
    </>
  )
}
