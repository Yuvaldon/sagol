import { t } from '@i18n'
import { X } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'
import type { OptionRow } from './OptionsMenu'

// What a screen was asked to show, sort or group by, under its head (D-577): a capsule for each thing that is other than the
// default, and a press takes that one out. Before them all, and in its place also when they go on past the edge, an ✕ that
// takes out everything. With nothing chosen there is nothing here, and the screen has the room.

const ICON = 15
const CLEAR_ICON = 16
const WORD = ' '
const CHIP = 'press-room inline-flex h-chip shrink-0 cursor-pointer items-center rounded-full outline-focus outline-offset-2 data-focus-visible:outline-2'

export interface ChosenRowProps {
  /** The rows of the screen's own options. */
  readonly rows: readonly OptionRow[]
  /** Everything back to what the screen starts with. */
  readonly onClear: () => void
  /** Where the row sits on its screen. */
  readonly className?: string
}

export function ChosenRow({ rows, onClear, className = '' }: ChosenRowProps) {
  const chips = rows.flatMap((row) => row.chips ?? [])
  if (chips.length === 0) return null
  return (
    <div role="group" aria-label={t('kit.chosen')} className={`flex shrink-0 items-center gap-sm ${className}`}>
      <AriaButton aria-label={t('kit.chosenClear')} onPress={onClear} className={`${CHIP} w-chip justify-center bg-inner text-text-muted`}>
        <X aria-hidden size={CLEAR_ICON} strokeWidth={2.4} />
      </AriaButton>
      <div className="no-bar -my-xs flex min-w-none flex-1 gap-sm overflow-x-auto overscroll-x-contain py-xs">
        {chips.map(({ key, text, reset }) => (
          <AriaButton key={key} aria-label={[t('kit.chosenRemove'), text].join(WORD)} onPress={reset} className={`${CHIP} gap-xs bg-action-soft ps-md pe-sm text-small font-semibold text-on-action-soft`}>
            <span className="whitespace-nowrap">{text}</span>
            <X aria-hidden size={ICON} strokeWidth={2.4} className="shrink-0" />
          </AriaButton>
        ))}
      </div>
    </div>
  )
}
