import { useSignOut, useUnsent } from '@logic'
import { useState, type ReactNode } from 'react'
import { SmallDialog } from '../../patterns/Dialogs'
import { useNotices } from '../notices'

// Signing out takes with it what this phone keeps, and what still waits on it to be sent would be lost (D-579): then, and only
// then, it asks first. With no connection nobody is signed out, and it says so.

export function useSignOutStep(onLeave: () => void): { readonly signOut: () => void; readonly question: ReactNode } {
  const { signOut, isPending } = useSignOut()
  const unsent = useUnsent()
  const notices = useNotices()
  const [asking, setAsking] = useState(false)
  const leave = () => {
    setAsking(false)
    onLeave()
    void signOut().then((result) => {
      if (!result.ok) notices.fail(result.error)
    })
  }
  return {
    signOut: () => {
      if (unsent > 0) setAsking(true)
      else leave()
    },
    question: asking ? (
      <SmallDialog
        role="alertdialog"
        tone="danger"
        titleKey="offline.leaveTitle"
        hintKey="offline.leaveHint"
        confirmKey="account.signOut"
        isPending={isPending}
        onConfirm={leave}
        onCancel={() => {
          setAsking(false)
        }}
      />
    ) : null,
  }
}
