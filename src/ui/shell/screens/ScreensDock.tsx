import { NEW_ENTITY, PANEL_IDS, SHELL, TOOLTIP, TWO_SCREENS, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { askedDay, useDateWindow, useNewLeaveFill, usePanel, useShellPlace, useToday, useWaiting, type NewLeaveDraft } from '@logic'
import { Calendar, Plus, Users, type LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useBoardView } from '../../board/views'
import { useWrittenRequests } from '../../modules/leaves/written'
import { NameTooltip } from '../../primitives/Button'
import { useShellChrome } from '../chrome'
import { AddCapsule, CapsuleFace } from './AddCapsule'
import { useScreens } from './screens'

// The foot of the pilot's two screens (D-536): the two destinations in the middle, for who has both, and over them the
// capsule that adds a request on the day chosen in the calendar. Read downward, or with a day raised, the bar shrinks to the
// circle of the screen in sight beside the capsule, and a press on it, or a scroll up, brings it back. Who has the calendar
// alone has the capsule alone. Among the people there is no day, so the plain "+" stands in the capsule's place.

type Destination = (typeof TWO_SCREENS.tabs)[number]

const TABS: Readonly<Record<Destination, { readonly Icon: LucideIcon; readonly labelKey: I18nKey }>> = {
  board: { Icon: Calendar, labelKey: 'workspace.board' },
  manage: { Icon: Users, labelKey: 'screens.people' },
}

const WORD = ' '
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'

type Place = CSSProperties & Record<'--place', number>

function WaitingDot() {
  return <span aria-hidden className="absolute end-md top-sm size-dot rounded-full border border-surface bg-action-solid" />
}

function Pair({ current, folded }: { readonly current: Destination; readonly folded: boolean }) {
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
              {...(folded ? { 'aria-expanded': false } : {})}
              onPress={() => {
                // Folded, the circle only brings the bar back; it leads nowhere.
                if (folded) {
                  chrome.showBar()
                  return
                }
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
  return (draft: NewLeaveDraft | null) => {
    written.hold(null)
    open(PANEL_IDS.leaves, { entity: NEW_ENTITY, ...(draft === null ? {} : { draft }) })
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

function PlainPlus() {
  const openForm = useOpenForm()
  const label = t('leaves.new')
  return (
    <TooltipTrigger delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
      <AriaButton
        aria-label={label}
        onPress={() => {
          openForm(null)
        }}
        className={`glass-bar-action pointer-events-auto absolute end-none bottom-none inline-flex size-action cursor-pointer items-center justify-center rounded-full ${FOCUS}`}
      >
        <Plus aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.action} />
      </AriaButton>
      <NameTooltip>{label}</NameTooltip>
    </TooltipTrigger>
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
  if (chrome.covered || screens === null) return null
  const folded = pair && chrome.barFolded
  const shown: Destination = current === 'manage' ? 'manage' : 'board'
  const capsule = pair ? 'pair-capsule' : 'lone-capsule'
  return (
    <nav
      aria-label={t('workspace.navigation')}
      // The keyboard alone: a finger's press on the circle has its own answer, above.
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) chrome.showBar()
      }}
      data-folded={folded}
      className="pair-dock pointer-events-none absolute inset-x-lg bottom-lg mx-auto max-w-drawer"
    >
      {pair ? <Pair current={shown} folded={folded} /> : null}
      {!screens.requests ? null : shown === 'manage' ? <PlainPlus /> : screens.whose.who === 'me' ? <AddCapsule className={capsule} /> : <FormCapsule className={capsule} />}
    </nav>
  )
}
