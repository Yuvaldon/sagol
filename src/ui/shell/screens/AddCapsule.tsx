import { SHELL } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import { usePerson, useRequestForm, type NewLeaveDraft } from '@logic'
import { Plus } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'
import { formatDate } from '../../patterns/dates'
import { useWriteRequest } from './writing'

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
  /** The main thing to do here now, once days were marked for it (D-594): the plus stands out. */
  readonly main?: boolean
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
  return <span className="min-w-none truncate">{[t('screens.askFor'), first, WORD, last].join('')}</span>
}

export function AddCapsule({ marked, days, draft, className, plain = false, main = false }: AddCapsuleProps) {
  const form = useRequestForm()
  const write = useWriteRequest()
  if (form === null) return null
  return (
    <AriaButton
      onPress={() => {
        write(draft)
      }}
      className={`${className} pointer-events-auto flex cursor-pointer items-center overflow-hidden rounded-full outline-focus outline-offset-2 data-focus-visible:outline-2 ${main ? 'bg-action-solid text-on-action shadow-float' : ''} ${plain ? 'justify-center' : 'glass-bar justify-between gap-md ps-xl pe-md text-start text-body text-text-muted'}`}
    >
      {/* The name gives way from its end, and the days are always read. */}
      <span className={plain ? 'sr-only' : 'flex min-w-none whitespace-pre tabular-nums'}>
        {marked === undefined ? null : <Name soldierId={marked} />}
        <span className="shrink-0">{[marked === undefined ? t('screens.addOn') : SEPARATOR, daysWords(days)].join('')}</span>
      </span>
      <Plus aria-hidden size={PLUS} strokeWidth={SHELL.tabStroke.action} className={`shrink-0 ${main ? '' : 'text-action-solid'}`} />
    </AriaButton>
  )
}
