import { SHELL, TOOLTIP, TWO_SCREENS, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { askedDays, useDateWindow, useNewLeaveFill, useSession, useShellPlace, useToday, useWaiting } from '@logic'
import { Calendar, Users, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useBoardView } from '../../board/views'
import { useKeyboardRoom } from '../../patterns/keyboardRoom'
import { NameTooltip } from '../../primitives/Button'
import { useShellChrome } from '../chrome'
import { AddCapsule } from './AddCapsule'
import { useScreens } from './screens'
import { SearchCapsule } from './SearchCapsule'

// The foot of the pilot's two screens (D-536, D-541): one row that stays where it is, whatever is read or raised. The two
// destinations, for who has both, and beside them a capsule of the same height: over the calendar it adds a request on the
// chosen day, and over a list it searches it. Who has the calendar alone has the capsule alone.

type Destination = (typeof TWO_SCREENS.tabs)[number]

const TABS: Readonly<Record<Destination, { readonly Icon: LucideIcon; readonly labelKey: I18nKey }>> = {
  board: { Icon: Calendar, labelKey: 'workspace.board' },
  manage: { Icon: Users, labelKey: 'screens.people' },
}

const WORD = ' '
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'

type Place = CSSProperties & Record<'--place', number>
type Room = CSSProperties & Record<'--keyboard', string>

function WaitingDot() {
  return <span aria-hidden className="absolute end-md top-sm size-dot rounded-full border border-surface bg-action-solid" />
}

function Pair({ current }: { readonly current: Destination }) {
  const place = useShellPlace()
  const chrome = useShellChrome()
  const { goToToday } = useDateWindow()
  const { count: waiting } = useWaiting()
  const where: Place = { '--place': TWO_SCREENS.tabs.indexOf(current) }
  return (
    <div className="pair-nav glass-bar pointer-events-auto flex items-center rounded-full">
      <span aria-hidden className="pair-place absolute rounded-full bg-tab-active shadow-rim" style={where} />
      {TWO_SCREENS.tabs.map((tab) => {
        const { Icon, labelKey } = TABS[tab]
        const active = tab === current
        const dot = tab === 'manage' && waiting > 0
        const label = t(labelKey)
        return (
          <TooltipTrigger key={tab} delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
            <AriaButton
              aria-label={dot ? [label, String(waiting), t('navigation.waiting')].join(WORD) : label}
              aria-current={active ? 'page' : false}
              onPress={() => {
                place.openTab(tab)
                if (!active) return
                chrome.toTop()
                if (tab === TWO_SCREENS.home) goToToday()
              }}
              className={`pair-tab relative inline-flex h-full cursor-pointer items-center justify-center rounded-full ${FOCUS} ${active ? 'text-action-solid' : 'text-text-muted'}`}
            >
              <Icon aria-hidden size={SHELL.tabIconPx} strokeWidth={active ? SHELL.tabStroke.active : SHELL.tabStroke.idle} />
              {dot ? <WaitingDot /> : null}
            </AriaButton>
            <NameTooltip>{label}</NameTooltip>
          </TooltipTrigger>
        )
      })}
    </div>
  )
}

/** The capsule over the calendar: on the days and the soldier marked on it, or on the chosen day and whose calendar it is. */
function CalendarCapsule({ className }: { readonly className: string }) {
  const screens = useScreens()
  const session = useSession()
  const { day, lastDay } = useShellChrome()
  const { view } = useBoardView()
  const marked = useNewLeaveFill(TWO_SCREENS.home, view)
  const today = useToday()
  if (today === null || screens === null) return null
  const { who, person } = screens.whose
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  const whose = who === 'me' ? own : person
  // A soldier marked with no day is asked for on the day in sight, as anyone is.
  const days = marked?.start_date !== undefined && marked.end_date !== undefined ? { start_date: marked.start_date, end_date: marked.end_date } : askedDays(day, lastDay, today)
  return <AddCapsule marked={marked?.soldier_id} days={days} draft={{ ...(whose === null ? {} : { soldier_id: whose }), ...marked, ...days }} className={className} />
}

export interface ScreensDockProps {
  readonly current: TabId
  /** Whether the reader has both screens, and so a bar. */
  readonly pair: boolean
}

export function ScreensDock({ current, pair }: ScreensDockProps) {
  const chrome = useShellChrome()
  const screens = useScreens()
  const keyboard = useKeyboardRoom()
  if (chrome.covered || screens === null) return null
  const shown: Destination = current === 'manage' ? 'manage' : 'board'
  const capsule = pair ? 'pair-capsule' : 'lone-capsule'
  // Over the calendar the keyboard belongs to what opens above it, and the row stays under it.
  const room: Room = { '--keyboard': `${String(shown === 'manage' ? keyboard : 0)}px` }
  return (
    <nav aria-label={t('workspace.navigation')} style={room} className="pair-dock pointer-events-none absolute inset-x-lg mx-auto max-w-drawer">
      {pair ? <Pair current={shown} /> : null}
      {shown === 'manage' ? (
        <SearchCapsule className={capsule} />
      ) : screens.requests ? (
        <CalendarCapsule className={capsule} />
      ) : null}
    </nav>
  )
}
