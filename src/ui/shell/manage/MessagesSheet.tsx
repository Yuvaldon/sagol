import { ANNOUNCEMENT_MAX_LENGTH, type SentAnnouncement, type SoldierId } from '@contracts'
import { t } from '@i18n'
import { recipientsOf, sentTo, useMessagePeople, useOverlayLayer, useSentMessages, useSoldiersWithArchived, useTimezone } from '@logic'
import { ArrowUp } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Button as AriaButton, TextArea, TextField } from 'react-aria-components'
import { RowListContext, useOpenRow, useRowList, useUnfolded } from '../../board/day/openRow'
import { SmallDialog } from '../../patterns/Dialogs'
import { formatInstant } from '../../patterns/dates'
import { FormSheet, RoundSend, WhomLine } from '../../patterns/FormSheet'
import { PeoplePicker } from '../../patterns/PeoplePicker'
import { peopleText } from '../../patterns/people'
import { Button } from '../../primitives/Button'
import { useNotices } from '../notices'

// A message to the people (D-576, D-585), written as a request is (D-544): whom it is for is a line above the words, a press on it
// lists the people in the form's own place, and one round button sends it. Under it what was sent, each with how many
// read it. It comes to each at their next entry, and to the phone of whoever turned notifications on.

const WORD = ' '
const SEPARATOR = ' · '
const ICON = 20
const STROKE = 2.4
const LINES = 3
const NO_SOLDIERS: readonly never[] = []

/** What was sent: its first words, to whom, when and how many read it. Opened in its place, all of it, and the way to take it back. */
function SentRow({ message, to, onTakeBack }: { readonly message: SentAnnouncement; readonly to: string; readonly onTakeBack: () => void }) {
  const id = useId()
  const panel = useId()
  const box = useRef<HTMLLIElement>(null)
  const timezone = useTimezone()
  const list = useRowList()
  const open = list.open === id
  const { shown, folding } = useUnfolded(open)
  const read = [t('messages.read'), String(message.read_count), t('messages.of'), String(message.reader_count)].join(WORD)
  const about = [to, timezone === null ? '' : formatInstant(message.created_at, timezone, 'dayMonth'), read].filter((part) => part !== '').join(SEPARATOR)
  return (
    <li ref={box}>
      <AriaButton
        aria-expanded={open}
        {...(shown ? { 'aria-controls': panel } : {})}
        onPress={() => {
          list.toggle(id, box.current)
        }}
        className="flex min-h-action w-full min-w-none cursor-pointer flex-col justify-center rounded-card px-md py-snug text-start outline-focus -outline-offset-2 data-focus-visible:outline-2"
      >
        <span className={`w-full text-heading ${open ? 'whitespace-pre-line' : 'truncate'}`}>{message.body}</span>
        <span className="w-full truncate text-small text-text-muted tabular-nums">{about}</span>
      </AriaButton>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <div className="grid px-md pt-xs pb-lg">
              <Button variant="tile" onPress={onTakeBack}>
                {t('messages.takeBack')}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </li>
  )
}

export function MessagesSheet({ onClose }: { readonly onClose: () => void }) {
  const { sent, send, isSending, takeBack } = useSentMessages()
  const able = useMessagePeople()
  // A message that was sent keeps whom it was sent to, also once they were archived.
  const everyone = useSoldiersWithArchived()
  const notices = useNotices()
  const rows = useOpenRow()
  const people = able.status === 'ready' ? able.value : NO_SOLDIERS
  const ids = people.map((person) => person.id)
  /** Nobody until somebody is pressed, as in a request: a message that went to everyone by itself can't be taken back from a phone. */
  const [chosen, setChosen] = useState<readonly SoldierId[]>(NO_SOLDIERS)
  const [picking, setPicking] = useState(false)
  const [body, setBody] = useState('')
  const [taking, setTaking] = useState<SentAnnouncement | null>(null)
  const words = body.trim()
  const to = recipientsOf(chosen, ids)
  const stopPicking = () => {
    setPicking(false)
  }
  useOverlayLayer(picking, stopPicking)
  const nameOf = (message: SentAnnouncement) => {
    const named = sentTo(message)
    if (named === null) return t('messages.everyone')
    return (everyone.status === 'ready' ? peopleText(named, everyone.value) : null) ?? ''
  }
  const submit = async () => {
    if (to === null || words === '' || isSending) return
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
    <FormSheet label={t('messages.title')} onClose={picking ? stopPicking : onClose}>
      {picking ? (
        <PeoplePicker ask={t('messages.whom')} people={people} chosen={chosen} onChange={setChosen} onDone={stopPicking} />
      ) : (
        <>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
            className="flex flex-col gap-sm"
          >
            <WhomLine
              ask={t('messages.whom')}
              before={t('messages.to')}
              names={peopleText(chosen, people)}
              onPress={() => {
                setPicking(true)
              }}
            />
            <div className="flex items-end gap-sm">
              <TextField
                aria-label={t('messages.body')}
                value={body}
                onChange={(value) => {
                  setBody(value.slice(0, ANNOUNCEMENT_MAX_LENGTH))
                }}
                className="min-w-none flex-1"
              >
                <TextArea
                  name="body"
                  rows={LINES}
                  placeholder={t('messages.body')}
                  className="block w-full min-w-none rounded-notices bg-inner px-lg py-md text-input text-text outline-focus placeholder:text-text-muted data-focused:outline-2"
                />
              </TextField>
              <RoundSend label={t('messages.send')} isDisabled={words === '' || to === null || isSending}>
                <ArrowUp aria-hidden size={ICON} strokeWidth={STROKE} />
              </RoundSend>
            </div>
          </form>
          {messages.length === 0 ? null : (
            <section aria-label={t('messages.sentTitle')} className="flex flex-col pt-lg">
              <h3 className="px-md text-small font-bold text-text-muted">{t('messages.sentTitle')}</h3>
              <RowListContext value={rows}>
                <ul className="flex flex-col divide-y divide-divider">
                  {messages.map((message) => (
                    <SentRow
                      key={message.id}
                      message={message}
                      to={nameOf(message)}
                      onTakeBack={() => {
                        setTaking(message)
                      }}
                    />
                  ))}
                </ul>
              </RowListContext>
            </section>
          )}
        </>
      )}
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
    </FormSheet>
  )
}
