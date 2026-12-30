import { t } from '@i18n'
import type { DayPresence, OnDay } from '@logic'
import { Button as AriaButton } from 'react-aria-components'

// Who is present and who is away on the marked day (D-515): two numbers in the colors the board itself gives them, the
// bar of a day present and the pill of an absence. A press shows only them, and a second press everyone again. The one
// chosen gets a ring and the other's color steps back; its number stays as easy to read.

const SIDES = [
  { side: 'present', nameKey: 'presence.present', fill: 'bg-board-present', ink: 'text-on-board-present' },
  { side: 'away', nameKey: 'presence.absent', fill: 'bg-board-away', ink: 'text-text' },
] as const

export interface DayPillsProps {
  readonly counts: OnDay['counts']
  readonly only: DayPresence | undefined
  readonly onShow: (pressed: DayPresence) => void
}

export function DayPills({ counts, only, onShow }: DayPillsProps) {
  return SIDES.map(({ side, nameKey, fill, ink }) => {
    const chosen = only === side
    const back = only !== undefined && !chosen
    return (
      <AriaButton
        key={side}
        aria-label={[t(nameKey), String(counts[side])].join(', ')}
        aria-pressed={chosen}
        onPress={() => {
          onShow(side)
        }}
        className="inline-flex h-tab min-w-touch shrink-0 cursor-pointer items-center justify-center rounded-full outline-focus -outline-offset-2 data-focus-visible:outline-2"
      >
        <span
          aria-hidden
          data-side={side}
          className={`relative isolate inline-flex h-badge min-w-xl items-center justify-center rounded-full px-sm text-small font-bold tabular-nums ${back ? 'text-text' : ink} ${chosen ? 'outline-2 outline-offset-2 outline-text' : ''}`}
        >
          <span className={`absolute inset-none -z-1 rounded-full transition-opacity duration-exit ${fill} ${back ? 'opacity-40' : ''}`} />
          {counts[side]}
        </span>
      </AriaButton>
    )
  })
}
