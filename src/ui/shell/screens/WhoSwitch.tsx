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

function PersonCapsule({ soldierId, onLeave }: { readonly soldierId: SoldierId; readonly onLeave: () => void }) {
  const person = usePerson(soldierId)
  const name = person.status === 'ready' && person.value !== null ? fullName(person.value.soldier) : ''
  return (
    <AriaButton
      aria-label={[name, t('screens.everyone')].join(COMMA)}
      onPress={onLeave}
      className="inline-flex h-bar min-w-none cursor-pointer items-center gap-xs rounded-full bg-action-soft ps-md pe-sm text-body font-bold text-on-action-soft outline-focus outline-offset-2 data-focus-visible:outline-2"
    >
      <span className="truncate">{name}</span>
      <X aria-hidden size={CLOSE} strokeWidth={2.4} className="shrink-0" />
    </AriaButton>
  )
}

export function WhoSwitch({ whose }: { readonly whose: BoardWhoState }) {
  if (whose.person !== null) return <PersonCapsule soldierId={whose.person} onLeave={whose.leavePerson} />
  if (!whose.both) return null
  return <IconSwitch labelKey="screens.who" options={SIDES} value={whose.who} onChange={whose.choose} />
}
