import { SHELL } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import { usePerson, useRequestForm, type NewLeaveDraft } from '@logic'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { NewRequest } from '../../modules/leaves/request/NewRequest'
import { formatDate } from '../../patterns/dates'
import { useNotices } from '../notices'

// The capsule that adds a request on the chosen day (D-536), as a phone's own calendar adds an event: a press puts the
// cursor in the request's own form (D-544), which holds the days, and the soldier, that are chosen on the board.

const PLUS = 24
const WORD = ' '
const SEPARATOR = ' · '

export interface AddCapsuleProps {
  /** The days it adds on. */
  readonly days: { readonly start_date: CalendarDate; readonly end_date: CalendarDate }
  /** A soldier marked on the board (D-511): whom it adds for, said before the days. */
  readonly marked?: SoldierId | undefined
  /** What the form starts with. */
  readonly draft: NewLeaveDraft
  readonly className: string
  /** The plus alone, where the room is a circle's (D-565): its words are said, not seen. */
  readonly plain?: boolean
}

/** `12 בינו׳`, or `12 עד 15 בינו׳`: the month once, where both days are in it. */
function daysWords({ start_date: first, end_date: last }: AddCapsuleProps['days']): string {
  if (first === last) return formatDate(first, 'dayMonth')
  return [formatDate(first, first.slice(0, 7) === last.slice(0, 7) ? 'day' : 'dayMonth'), t('request.until'), formatDate(last, 'dayMonth')].join(WORD)
}

function Name({ soldierId }: { readonly soldierId: SoldierId }) {
  const person = usePerson(soldierId)
  if (person.status !== 'ready' || person.value === null) return null
  const { first_name: first, last_name: last } = person.value.soldier
  return (
    <>
      <span className="shrink-0">{[t('screens.askFor'), first].join('')}</span>
      <span className="min-w-none truncate">{[WORD, last].join('')}</span>
    </>
  )
}

export function AddCapsule({ marked, days, draft, className, plain = false }: AddCapsuleProps) {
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
        className={`${className} pointer-events-auto flex cursor-pointer items-center overflow-hidden rounded-full outline-focus outline-offset-2 data-focus-visible:outline-2 ${plain ? 'justify-center' : 'glass-bar justify-between gap-md ps-xl pe-md text-start text-body text-text-muted'}`}
      >
        {/* The last name gives way, and the first name and the days are always read. */}
        <span className={plain ? 'sr-only' : 'flex min-w-none whitespace-pre tabular-nums'}>
          {marked === undefined ? null : <Name soldierId={marked} />}
          <span className="shrink-0">{[marked === undefined ? t('screens.addOn') : SEPARATOR, daysWords(days)].join('')}</span>
        </span>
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
