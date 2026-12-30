import { t } from '@i18n'
import { useDayPart, useMyFirstName, useMyMove } from '@logic'
import { GREETINGS, moveText } from './moveText'

// The head of "היום" (D-522), the same for a soldier and for a commander: the greeting of the hour with the reader's name,
// and under it one sentence, when they leave or return next. No strip of days: the board has them.

const COMMA = ', '

export function Greeting() {
  const part = useDayPart()
  const name = useMyFirstName()
  const move = useMyMove()
  return (
    // The date and the bell stand over its first line's room.
    <section className="flex flex-col gap-sm pt-action pb-sm">
      {part === null ? null : <p className="text-greeting font-extrabold tracking-tight text-balance">{[t(GREETINGS[part]), ...(name === null ? [] : [name])].join(COMMA)}</p>}
      {move === null ? null : <p className="text-day font-bold tabular-nums">{moveText(move)}</p>}
    </section>
  )
}
