import { useRequestForm, type NewLeaveDraft } from '@logic'
import { useCallback, useState, type ReactNode } from 'react'
import { NewRequest } from '../../modules/leaves/request/NewRequest'
import { useNotices } from '../notices'
import { WriteRequestContext } from './writing'

/** Holds the form of the request that is written from the board, whichever foot the board has meanwhile. */
function Writing({ draft, onClose }: { readonly draft: NewLeaveDraft; readonly onClose: () => void }) {
  const form = useRequestForm()
  const notices = useNotices()
  if (form === null) return null
  return (
    <NewRequest
      form={form}
      draft={draft}
      onClose={onClose}
      onSent={(words) => {
        notices.say(words)
        onClose()
      }}
    />
  )
}

export function WritingScope({ children }: { readonly children: ReactNode }) {
  const [draft, setDraft] = useState<NewLeaveDraft | null>(null)
  const close = useCallback(() => {
    setDraft(null)
  }, [])
  return (
    <WriteRequestContext value={setDraft}>
      {children}
      {draft === null ? null : <Writing draft={draft} onClose={close} />}
    </WriteRequestContext>
  )
}
