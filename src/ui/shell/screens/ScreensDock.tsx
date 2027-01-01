import { NEW_ENTITY, PANEL_IDS, SHELL, TOOLTIP, TWO_SCREENS, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { askedDay, useDateWindow, useNewLeaveFill, usePanel, useShellPlace, useToday, useWaiting, type NewLeaveDraft } from '@logic'
import { Calendar, Users, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useBoardView } from '../../board/views'
import { useWrittenRequests } from '../../modules/leaves/written'
import { useKeyboardRoom } from '../../patterns/keyboardRoom'
import { NameTooltip } from '../../primitives/Button'
import { useShellChrome } from '../chrome'
import { AddCapsule, CapsuleFace } from './AddCapsule'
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

/** Opens the full form, on days and a soldier where they are known. */
function useOpenForm() {
  const { open } = usePanel()
  const written = useWrittenRequests()
  return (draft: NewLeaveDraft) => {
    written.hold(null)
    open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft })
  }
}

/** Over everyone's calendar a request is somebody's: a press opens the form, on the chosen day and the soldier it is on. */
function FormCapsule({ className }: { readonly className: string }) {
  const screens = useScreens()
  const { day } = useShellChrome()
  const { view } = useBoardView()
  const marked = useNewLeaveFill(TWO_SCREENS.home, view)
  const today = useToday()
  const openForm = useOpenForm()
  if (today === null) return null
  const person = screens?.whose.person ?? null
  const asked = marked?.start_date ?? askedDay(day, today)
  return (
    <CapsuleFace
      day={asked}
      className={className}
      onPress={() => {
        openForm(marked ?? { start_date: asked, end_date: asked, ...(person === null ? {} : { soldier_id: person }) })
      }}
    />
  )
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
      ) : !screens.requests ? null : screens.whose.who === 'me' ? (
        <AddCapsule className={capsule} />
      ) : (
        <FormCapsule className={capsule} />
      )}
    </nav>
  )
}
