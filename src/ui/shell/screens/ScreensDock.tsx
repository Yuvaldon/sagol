import { SHELL, TOOLTIP, TWO_SCREENS, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { useDateWindow, useOpenView, useShellPlace, useWaiting } from '@logic'
import { Calendar, Users, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useKeyboardRoom } from '../../patterns/keyboardRoom'
import { NameTooltip } from '../../primitives/Button'
import { useBoardView } from '../../board/views'
import { useShellChrome } from '../chrome'
import { AddCapsule } from './AddCapsule'
import { useAskedHere } from './askedHere'
import { useLongPress } from '../../board/gestures'
import { useState } from 'react'
import { PeopleColumn } from './PeopleColumn'
import { useHeldTab } from './heldTab'
import { useScreens } from './screens'
import { SearchCapsule } from './SearchCapsule'
import { useSideFrame } from './sideBoard'
import { ViewColumn } from './ViewColumn'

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
  const { view, views } = useBoardView()
  const screens = useScreens()
  const openView = useOpenView()
  const held = useHeldTab(views, openView)
  const { hold } = held
  const [lists, setLists] = useState(false)
  const people = useLongPress(() => {
    setLists(true)
  })
  return (
    <>
    {held.open ? (
      <ViewColumn
        views={views}
        // One's own calendar is the calendar, whatever view the others were left on.
        current={current !== TWO_SCREENS.home ? null : screens?.whose.who === 'me' ? 'calendar' : view}
        pointed={held.pointed}
        onPick={(picked) => {
          held.close()
          openView(picked)
        }}
        onClose={held.close}
        onOutside={held.pressedOutside}
      />
    ) : null}
    {lists ? <PeopleColumn /> : null}
    <div className="pair-nav glass-bar pointer-events-auto flex items-center rounded-full">
      <span aria-hidden className="pair-place absolute rounded-full bg-dock-active shadow-rim" style={where} />
      {TWO_SCREENS.tabs.map((tab) => {
        const { Icon, labelKey } = TABS[tab]
        const active = tab === current
        const dot = tab === 'manage' && waiting > 0
        const label = t(labelKey)
        return (
          <TooltipTrigger key={tab} delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
            <AriaButton
              {...(tab === TWO_SCREENS.home
                ? { ref: held.bindTab, onPointerDownCapture: hold.onPointerDown, onPointerMove: hold.onPointerMove, onPointerUpCapture: hold.onPointerUp, onPointerCancel: hold.onPointerCancel }
                : { onPointerDownCapture: people.onPointerDown, onPointerMove: people.onPointerMove, onPointerUpCapture: people.onPointerUp, onPointerCancel: people.onPointerCancel })}
              aria-label={dot ? [label, String(waiting), t('navigation.waiting')].join(WORD) : label}
              aria-current={active ? 'page' : false}
              onPress={() => {
                // A press that was held opened the views.
                if (tab === TWO_SCREENS.home && hold.consumed()) return
                if (tab === 'manage' && people.consumed()) return
                place.openTab(tab)
                if (!active) return
                chrome.toTop()
                if (tab === TWO_SCREENS.home) goToToday()
              }}
              className={`pair-tab relative inline-flex h-full touch-none select-none cursor-pointer items-center justify-center rounded-full ${FOCUS} ${active ? 'text-action-solid' : 'text-text-muted'}`}
            >
              <Icon aria-hidden size={SHELL.tabIconPx} strokeWidth={active ? SHELL.tabStroke.active : SHELL.tabStroke.idle} />
              {dot ? <WaitingDot /> : null}
            </AriaButton>
            <NameTooltip>{label}</NameTooltip>
          </TooltipTrigger>
        )
      })}
    </div>
    </>
  )
}

/** The capsule over the calendar: on the days and the soldier marked on it, or on the chosen day and whose calendar it is. */
function CalendarCapsule({ className }: { readonly className: string }) {
  const asked = useAskedHere()
  return asked === null ? null : <AddCapsule {...asked} className={className} />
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
  const side = useSideFrame()
  const shown: Destination = current === 'manage' ? 'manage' : 'board'
  // On its side the board has one circle of its own instead (D-565).
  if (chrome.covered || screens === null || (side && shown === 'board')) return null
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
