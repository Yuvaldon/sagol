import type { BoardWho } from '@config'
import type { SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName, usePerson, type BoardWhoState } from '@logic'
import { User, X } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'
import { BisonIcon } from '../../kit/Bison'
import { IconSwitch, type IconSwitchOption } from '../../kit/IconSwitch'

// Whose calendar it is (D-536), in the middle of the head: the reader's own or everyone's, a person and the company's emblem in a small capsule (D-553); and
// while it is on one soldier, their name, with the way back to everyone. Who reads nobody else has neither.

const SIDES: readonly IconSwitchOption<BoardWho>[] = [
  { id: 'me', labelKey: 'screens.whoMe', Icon: User },
  { id: 'all', labelKey: 'screens.whoAll', Icon: BisonIcon },
]
const CLOSE = 17
const COMMA = ', '

function PersonCapsule({ soldierId, upright, onLeave }: { readonly soldierId: SoldierId; readonly upright: boolean; readonly onLeave: () => void }) {
  const person = usePerson(soldierId)
  const name = person.status === 'ready' && person.value !== null ? fullName(person.value.soldier) : ''
  return (
    <AriaButton
      aria-label={[name, t('screens.everyone')].join(COMMA)}
      onPress={onLeave}
      className={`inline-flex min-w-none cursor-pointer items-center bg-action-soft font-bold text-on-action-soft outline-focus outline-offset-2 data-focus-visible:outline-2 ${upright ? 'max-w-full flex-col gap-2xs rounded-card p-sm text-small' : 'h-bar gap-xs rounded-full ps-md pe-sm text-body'}`}
    >
      <span className={upright ? 'line-clamp-2 max-w-full text-center leading-tight' : 'truncate'}>{name}</span>
      <X aria-hidden size={CLOSE} strokeWidth={2.4} className="shrink-0" />
    </AriaButton>
  )
}

/** `upright` in the rail of a phone on its side (D-594). */
export function WhoSwitch({ whose, upright = false }: { readonly whose: BoardWhoState; readonly upright?: boolean }) {
  if (whose.person !== null) return <PersonCapsule soldierId={whose.person} upright={upright} onLeave={whose.leavePerson} />
  if (!whose.both) return null
  return <IconSwitch labelKey="screens.who" options={SIDES} value={whose.who} onChange={whose.choose} upright={upright} />
}
