import { ANNOUNCEMENT_MAX_LENGTH, type SentAnnouncement, type SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, useSentMessages, useSoldiers, useSoldiersWithArchived, useTimezone } from '@logic'
import { X } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { StopDrawer } from '../../kit/StopDrawer'
import { SmallDialog } from '../../patterns/Dialogs'
import { DrawerAction } from '../../patterns/DrawerAction'
import { formatInstant } from '../../patterns/dates'
import { ChoiceRow } from '../../primitives/ChoiceRow'
import { TextAreaField } from '../../primitives/TextAreaField'
import type { SelectOption } from '../../primitives/SelectField'
import { useNotices } from '../notices'

// A message to the people (D-576): to whom, the words, and what was sent with how many read it. It comes to each at their next
// entry, and to the phone of whoever turned notifications on.

const WORD = ' '
const SEPARATOR = ' · '
const ICON = 18
const EVERYONE = 'everyone'
const NO_SOLDIERS: readonly never[] = []

function SentRow({ message, to, onTakeBack }: { readonly message: SentAnnouncement; readonly to: string; readonly onTakeBack: () => void }) {
  const timezone = useTimezone()
  const read = [t('messages.read'), String(message.read_count), t('messages.of'), String(message.reader_count)].join(WORD)
  return (
    <li className="flex items-center gap-sm border-b border-divider py-sm last:border-none">
      <span className="flex min-w-none flex-1 flex-col gap-2xs">
        <span className="line-clamp-2 text-body whitespace-pre-line">{message.body}</span>
        <span className="text-small text-text-muted tabular-nums">{[to, timezone === null ? '' : formatInstant(message.created_at, timezone, 'dayMonth'), read].filter((part) => part !== '').join(SEPARATOR)}</span>
      </span>
      <AriaButton
        aria-label={[t('messages.takeBack'), message.body].join(WORD)}
        onPress={onTakeBack}
        className="press-room inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-focus data-focus-visible:outline-2"
      >
        <X aria-hidden size={ICON} />
      </AriaButton>
    </li>
  )
}

export function MessagesDrawer({ onClose }: { readonly onClose: () => void }) {
  const { sent, send, isSending, takeBack } = useSentMessages()
  const soldiers = useSoldiers()
  // A message that was sent keeps whom it was sent to, also once they were archived.
  const everyone = useSoldiersWithArchived()
  const notices = useNotices()
  const [to, setTo] = useState<SoldierId | null>(null)
  const [body, setBody] = useState('')
  const [taking, setTaking] = useState<SentAnnouncement | null>(null)
  const people = soldiers.status === 'ready' ? soldiers.value : NO_SOLDIERS
  const options: readonly SelectOption<SoldierId | null>[] = [
    { key: EVERYONE, value: null, label: { key: 'messages.everyone' } },
    ...people.map((person) => ({ key: person.id, value: person.id, label: { text: fullName(person) } })),
  ]
  const nameOf = (id: SoldierId | null) => {
    if (id === null) return t('messages.everyone')
    const person = everyone.status === 'ready' ? everyone.value.find((one) => one.id === id) : undefined
    return person === undefined ? '' : fullName(person)
  }
  const words = body.trim()
  const submit = async () => {
    const result = await send(words, to)
    if (!result.ok) {
      notices.fail(result.error)
      return
    }
    setBody('')
    onClose()
    notices.say(t('messages.sent'))
  }
  const messages = sent.status === 'ready' ? sent.value : NO_SOLDIERS
  return (
    <StopDrawer title={t('messages.title')} opensAt="full" onClose={onClose}>
      <div className="flex flex-col gap-lg">
        <ChoiceRow labelKey="messages.to" name="to" value={to} options={options} onChange={setTo} error={null} searchKey="request.search" />
        <TextAreaField
          labelKey="messages.body"
          name="body"
          value={body}
          onChange={(value) => {
            setBody(value.slice(0, ANNOUNCEMENT_MAX_LENGTH))
          }}
          error={null}
        />
      </div>
      {messages.length === 0 ? null : (
        <section aria-label={t('messages.sentTitle')} className="flex flex-col pt-lg">
          <h3 className="text-small font-bold text-text-muted">{t('messages.sentTitle')}</h3>
          <ul className="flex flex-col">
            {messages.map((message) => (
              <SentRow
                key={message.id}
                message={message}
                to={nameOf(message.soldier_id)}
                onTakeBack={() => {
                  setTaking(message)
                }}
              />
            ))}
          </ul>
        </section>
      )}
      <DrawerAction isDisabled={words === '' || isSending} onPress={() => void submit()}>
        {t('messages.send')}
      </DrawerAction>
      {taking === null ? null : (
        <SmallDialog
          role="alertdialog"
          tone="danger"
          titleKey="messages.takeBackTitle"
          hintKey="messages.takeBackHint"
          confirmKey="messages.takeBack"
          isPending={false}
          onCancel={() => {
            setTaking(null)
          }}
          onConfirm={() => {
            const message = taking
            setTaking(null)
            void takeBack({ id: message.id }).then((result) => {
              if (!result.ok) notices.fail(result.error)
            })
          }}
        />
      )}
    </StopDrawer>
  )
}
