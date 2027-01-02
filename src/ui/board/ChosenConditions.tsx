import { t } from '@i18n'
import { X } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'
import { useChoiceRows } from './choiceRows'

// What a board is asked to show, under its head (D-558): a small capsule for each condition, and a press takes it out. With
// none there is nothing here, and the board has the room.

const ICON = 15
const WORD = ' '

export function ChosenConditions() {
  const { chosen } = useChoiceRows()
  if (chosen.length === 0) return null
  return (
    <div role="group" aria-label={t('board.conditionsLabel')} className="flex shrink-0 flex-wrap gap-sm px-md pb-sm">
      {chosen.map(({ key, text, remove }) => (
        <AriaButton
          key={key}
          aria-label={[t('filters.remove'), text].join(WORD)}
          onPress={remove}
          className="press-room inline-flex h-chip max-w-full cursor-pointer items-center gap-xs rounded-full bg-action-soft ps-md pe-sm text-small font-semibold text-on-action-soft outline-focus outline-offset-2 data-focus-visible:outline-2"
        >
          <span className="truncate">{text}</span>
          <X aria-hidden size={ICON} strokeWidth={2.4} className="shrink-0" />
        </AriaButton>
      ))}
    </div>
  )
}
