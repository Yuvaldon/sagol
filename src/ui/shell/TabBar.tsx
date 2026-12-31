import { NEW_ENTITY, PANEL_IDS, SHELL, TOOLTIP, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { useDateWindow, useLinkReviewAccess, useNewLeaveFill, usePanel, useShellPlace, useWaiting } from '@logic'
import { Calendar, ClipboardCheck, House, Plus, User, Users, type LucideIcon } from 'lucide-react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useBoardView } from '../board/views'
import { NameTooltip } from '../primitives/Button'
import { useScreens } from './screens/screens'
import { useShellChrome } from './chrome'

// The tab bar (D-455): the destinations as icons on one floating glass capsule at the inline start, each with its name read
// aloud and shown as a tooltip. The one in sight sits in a lighter capsule, which slides to the next. While a page scrolls
// down the bar folds, where it stands, to one circle with the icon of the place in sight, and the action circle at the
// other end goes with it; a press on the circle, a small scroll up or the keyboard brings both back (D-530). While days are marked for a request the bar is
// folded too, and the action circle stays and widens with them (D-533). The action
// circle is on every destination (D-503). On a wide screen the same destinations stand in the side rail on the inline
// start, each with its name under its icon, the action circle first (D-460, D-491).

const TABS: Readonly<Record<TabId, { readonly Icon: LucideIcon; readonly labelKey: I18nKey }>> = {
  today: { Icon: House, labelKey: 'shell.tabToday' },
  board: { Icon: Calendar, labelKey: 'workspace.board' },
  manage: { Icon: ClipboardCheck, labelKey: 'navigation.tab' },
  me: { Icon: User, labelKey: 'shell.tabMe' },
}

const PEOPLE = { Icon: Users, labelKey: 'screens.people' } as const

const WORD = ' '
const FOCUS = 'outline-focus outline-offset-2 data-focus-visible:outline-2'

export interface TabBarProps {
  /** The destinations this actor has, in the bar's order (D-455). */
  readonly tabs: readonly TabId[]
  /** The destination in sight. */
  readonly current: TabId
  /** Whether the actor may request a leave for themself now: the action circle. */
  readonly action: boolean
}

/** What a press on a destination does, and whether "ניהול" counts what waits behind it. */
function useTabs(current: TabId) {
  const place = useShellPlace()
  const panel = usePanel()
  const chrome = useShellChrome()
  const { goToToday } = useDateWindow()
  const { view } = useBoardView()
  const fill = useNewLeaveFill(current, view)
  // What waits behind "ניהול": the join requests the actor reviews (D-150), so none hides behind the tab (D-254).
  const links = useLinkReviewAccess()
  const joins = links.allowed ? links.pending : 0
  // In the pilot's two screens the second is the people, and both kinds of request wait behind it (D-536).
  const paired = useScreens() !== null
  const { count } = useWaiting()
  const waiting = paired ? count : joins
  const metaOf = (tab: TabId) => (paired && tab === 'manage' ? PEOPLE : TABS[tab])
  const press = (tab: TabId) => {
    place.openTab(tab)
    if (tab !== current) return
    // The tab in sight leads back to where the destination starts: its first screen at its top, the board on today. It is
    // not the way back of the page that is open, which a notification may have led to (D-523).
    chrome.toTop()
    if (tab === 'board') goToToday()
  }
  const nameOf = (tab: TabId) => {
    const label = t(metaOf(tab).labelKey)
    return tab === 'manage' && waiting > 0 ? [label, String(waiting), t('navigation.waiting')].join(WORD) : label
  }
  const newLeave = () => {
    panel.open(PANEL_IDS.leaves, { entity: NEW_ENTITY, ...(fill === null ? {} : { draft: fill }) })
  }
  return { chrome, press, nameOf, counted: (tab: TabId) => tab === 'manage' && waiting > 0, newLeave, metaOf }
}

/** The dot of what waits behind a destination. */
function WaitingDot() {
  return <span aria-hidden className="absolute end-sm top-sm size-dot rounded-full border border-surface bg-action-solid" />
}

export function TabBar({ tabs, current, action }: TabBarProps) {
  const { chrome, press, nameOf, counted, newLeave } = useTabs(current)
  if (chrome.covered) return null
  const newLeaveLabel = t('leaves.new')
  const { asking, showBar } = chrome
  const folded = chrome.barFolded || asking !== null
  return (
    <nav
      aria-label={t('workspace.navigation')}
      // The keyboard alone: a finger's press on the circle has its own answer, below.
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) showBar()
      }}
      data-folded={folded}
      className="pointer-events-none absolute inset-x-lg bottom-lg mx-auto flex h-dock max-w-drawer items-center justify-between gap-sm"
    >
      <div className="glass-bar pointer-events-auto relative flex h-dock items-center rounded-full px-xs">
        {/* The place of the destination in sight: one lighter capsule that slides, and no icon moves for it. */}
        <span
          aria-hidden
          className="dock-place absolute inset-y-xs w-tab rounded-full bg-tab-active shadow-rim"
          style={{ insetInlineStart: `calc(var(--spacing-xs) + var(--spacing-tab) * ${String(folded ? 0 : tabs.indexOf(current))})` }}
        />
        {tabs.map((tab) => {
          const { Icon, labelKey } = TABS[tab]
          const active = tab === current
          return (
            <TooltipTrigger key={tab} delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
              <AriaButton
                aria-label={nameOf(tab)}
                aria-current={active ? 'page' : false}
                {...(folded ? { 'aria-expanded': false } : {})}
                onPress={() => {
                  // Folded, the circle only brings the bar back; it leads nowhere. Marked days go with it.
                  asking?.onClear()
                  if (folded) showBar()
                  else press(tab)
                }}
                className={`dock-tab relative inline-flex h-full cursor-pointer items-center justify-center rounded-full ${FOCUS} ${
                  active ? 'text-action-solid' : 'text-text-muted'
                }`}
              >
                <Icon aria-hidden size={SHELL.tabIconPx} strokeWidth={active ? SHELL.tabStroke.active : SHELL.tabStroke.idle} />
                {counted(tab) ? <WaitingDot /> : null}
              </AriaButton>
              <NameTooltip>{t(labelKey)}</NameTooltip>
            </TooltipTrigger>
          )
        })}
      </div>
      {action ? (
        <TooltipTrigger delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
          <AriaButton
            aria-label={asking === null ? newLeaveLabel : [newLeaveLabel, asking.text].join(WORD)}
            onPress={asking === null ? newLeave : asking.onAsk}
            data-asking={asking !== null}
            className={`dock-action glass-bar-action pointer-events-auto inline-flex h-dock min-w-dock shrink-0 cursor-pointer items-center justify-center gap-sm rounded-full ${asking === null ? '' : 'px-lg'} ${FOCUS}`}
          >
            <Plus aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.action} className="shrink-0" />
            {asking === null ? null : <span className="ask-days text-body font-bold whitespace-nowrap tabular-nums">{asking.text}</span>}
          </AriaButton>
          <NameTooltip>{newLeaveLabel}</NameTooltip>
        </TooltipTrigger>
      ) : null}
    </nav>
  )
}

/**
 * The side rail of a wide screen (D-460, D-491): the destinations stacked on the inline start, each its icon with its
 * name under it, the one in sight on the lighter capsule. The action circle comes first, on every destination, as the
 * bar's own circle does (D-503). The rail stays while a page scrolls and while a tray is up: the tray has its own place.
 */
export function SideRail({ tabs, current, action }: TabBarProps) {
  const { press, nameOf, counted, newLeave, metaOf } = useTabs(current)
  return (
    <nav aria-label={t('workspace.navigation')} className="rail-safe flex w-rail shrink-0 flex-col items-center gap-md border-e border-divider-strong">
      {action ? (
        <TooltipTrigger delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
          <AriaButton
            aria-label={t('leaves.new')}
            onPress={newLeave}
            className={`inline-flex size-action shrink-0 cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action shadow-primary ${FOCUS}`}
          >
            <Plus aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.action} />
          </AriaButton>
          <NameTooltip>{t('leaves.new')}</NameTooltip>
        </TooltipTrigger>
      ) : null}
      {tabs.map((tab) => {
        const { Icon, labelKey } = metaOf(tab)
        const active = tab === current
        return (
          <AriaButton
            key={tab}
            aria-label={nameOf(tab)}
            aria-current={active ? 'page' : false}
            onPress={() => {
              press(tab)
            }}
            className={`group relative flex w-full cursor-pointer flex-col items-center gap-xs rounded-control py-xs ${FOCUS} ${active ? 'text-action-solid' : 'text-text-muted'}`}
          >
            <span
              aria-hidden
              className={`inline-flex h-control w-tab items-center justify-center rounded-full ${active ? 'bg-tab-active shadow-rim' : 'group-data-hovered:bg-inner'}`}
            >
              <Icon size={SHELL.railIconPx} strokeWidth={active ? SHELL.tabStroke.active : SHELL.tabStroke.idle} />
            </span>
            <span aria-hidden className={`text-caption ${active ? 'font-bold' : 'font-semibold'}`}>
              {t(labelKey)}
            </span>
            {counted(tab) ? <WaitingDot /> : null}
          </AriaButton>
        )
      })}
    </nav>
  )
}
