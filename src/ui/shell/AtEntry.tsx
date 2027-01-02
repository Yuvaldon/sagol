import { t } from '@i18n'
import { useNothingOpen, useNotificationInvitation, usePanel, useUnreadMessage } from '@logic'
import { useState } from 'react'
import { InfoDialog, ReadDialog } from '../patterns/Dialogs'
import { Button } from '../primitives/Button'
import { useInboxAccess } from './inboxAccess'
import { dynamicWords } from './me/pace'
import { useNotices } from './notices'

// What stands before the app at entry in the two screens, one thing at a time and never over what is open: a message that waits
// to be read (D-576), and then the invitation to notifications (D-575).

/** One sentence and two buttons, over the foot of the screen. What the phone itself asks comes only after a yes. */
function Invitation() {
  const { way, adds, accept, answer, isPending } = useNotificationInvitation()
  const approves = useInboxAccess()
  const notices = useNotices()
  const [steps, setSteps] = useState(false)
  if (steps) {
    return (
      <InfoDialog
        titleKey="account.installIosTitle"
        hintKey="account.installIosHint"
        onClose={() => {
          setSteps(false)
          answer()
        }}
      />
    )
  }
  if (way === null) return null
  const yes = async () => {
    const result = await accept()
    if (!result.ok) notices.fail(result.error)
    else if (result.value === 'refused') notices.say(t('notifications.invitation.later'))
    // Who answers others learns here how it comes: from then on it is theirs to change in the profile.
    else notices.say(approves ? dynamicWords() : t('notifications.invitation.on'))
  }
  return (
    <div className="pointer-events-none fixed inset-x-lg bottom-above-bottom-bar z-10 flex justify-center">
      <section aria-label={t('notifications.invitation.label')} className="glass-card pointer-events-auto flex w-full max-w-sheet flex-col gap-md rounded-card p-lg">
        <p className="text-body font-semibold">{t(adds ? 'notifications.invitation.add' : 'notifications.invitation.allow')}</p>
        <div className="grid grid-cols-2 gap-sm">
          <Button
            onPress={() => {
              answer()
              notices.say(t('notifications.invitation.later'))
            }}
          >
            {t('notifications.invitation.no')}
          </Button>
          <Button
            variant="primary"
            isDisabled={isPending}
            onPress={() => {
              if (way === 'steps') setSteps(true)
              else void yes()
            }}
          >
            {t('notifications.invitation.yes')}
          </Button>
        </div>
      </section>
    </div>
  )
}

/** `invites` is off over a tool's page: the invitation waits for the two screens, and covers nothing that is being worked on. */
export function AtEntry({ invites }: { readonly invites: boolean }) {
  const { message, read } = useUnreadMessage()
  const { panel } = usePanel()
  const clear = useNothingOpen()
  // One that came while something was open waits until it is closed; once it is up it stays, though it is then what is open.
  const [up, setUp] = useState<string | null>(null)
  const waits = message !== null && up !== message.id
  if (waits && clear && panel === null) setUp(message.id)
  if (panel !== null) return null
  if (message !== null) {
    if (waits) return null
    return <ReadDialog key={message.id} title={[t('messages.from'), message.author_name].join('')} body={message.body} confirmKey="messages.understood" onConfirm={read} />
  }
  return invites ? <Invitation /> : null
}
