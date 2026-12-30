import { NEW_ENTITY, PANEL_IDS, SHELL, TOOLTIP, type TabId } from '@config'
import { t, type I18nKey } from '@i18n'
import { useDateWindow, useLinkReviewAccess, useNewLeaveFill, usePanel, useShellPlace } from '@logic'
import { ChartNoAxesGantt, ClipboardCheck, House, Plus, User, type LucideIcon } from 'lucide-react'
import { Button as AriaButton, TooltipTrigger } from 'react-aria-components'
import { useBoardView } from '../board/views'
import { NameTooltip } from '../primitives/Button'
import { useShellChrome } from './chrome'

// The tab bar (D-455): the destinations as icons on one floating glass capsule, each with its name read aloud and
// shown as a tooltip. The one in sight sits in a lighter capsule, which slides to the next. The bar never leaves: while a
// page scrolls down it only loses height, around its own middle, and takes it back when the page scrolls up or the
// keyboard reaches it (D-513, S8). The action circle stands at
// the bar's end on every destination, so the bar keeps its place between them (D-503). On a wide screen the same destinations stand in the side rail on the inline start, each
// with its name under its icon, the action circle first (D-460, D-491).

const TABS: Readonly<Record<TabId, { readonly Icon: LucideIcon; readonly labelKey: I18nKey }>> = {
  today: { Icon: House, labelKey: 'shell.tabToday' },
  board: { Icon: ChartNoAxesGantt, labelKey: 'workspace.board' },
  manage: { Icon: ClipboardCheck, labelKey: 'navigation.tab' },
  me: { Icon: User, labelKey: 'shell.tabMe' },
}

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
  const waiting = links.allowed ? links.pending : 0
  const press = (tab: TabId) => {
    place.openTab(tab)
    if (tab !== current) return
    // The tab in sight leads back to where the destination starts: its first screen at its top, the board on today. It is
    // not the way back of the page that is open, which a notification may have led to (D-523).
    chrome.toTop()
    if (tab === 'board') goToToday()
  }
  const nameOf = (tab: TabId) => {
    const label = t(TABS[tab].labelKey)
    return tab === 'manage' && waiting > 0 ? [label, String(waiting), t('navigation.waiting')].join(WORD) : label
  }
  const newLeave = () => {
    panel.open(PANEL_IDS.leaves, { entity: NEW_ENTITY, ...(fill === null ? {} : { draft: fill }) })
  }
  return { chrome, press, nameOf, counted: (tab: TabId) => tab === 'manage' && waiting > 0, newLeave }
}

/** The dot of what waits behind a destination. */
function WaitingDot() {
  return <span aria-hidden className="absolute end-sm top-sm size-dot rounded-full border border-surface bg-status-pending-line" />
}

export function TabBar({ tabs, current, action }: TabBarProps) {
  const { chrome, press, nameOf, counted, newLeave } = useTabs(current)
  if (chrome.covered) return null
  const newLeaveLabel = t('leaves.new')
  return (
    <nav
      aria-label={t('workspace.navigation')}
      onFocus={chrome.showBar}
      data-low={chrome.barLow}
      className="dock pointer-events-none absolute inset-x-lg bottom-lg flex h-dock items-center justify-center gap-sm"
    >
      <div className="dock-height glass-bar pointer-events-auto relative flex items-center rounded-full px-xs">
        {/* The place of the destination in sight: one lighter capsule that slides, and no icon moves for it. */}
        <span
          aria-hidden
          className="dock-place absolute inset-y-xs w-tab rounded-full bg-tab-active shadow-rim"
          style={{ insetInlineStart: `calc(var(--spacing-xs) + var(--spacing-tab) * ${String(tabs.indexOf(current))})` }}
        />
        {tabs.map((tab) => {
          const { Icon, labelKey } = TABS[tab]
          const active = tab === current
          return (
            <TooltipTrigger key={tab} delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
              <AriaButton
                aria-label={nameOf(tab)}
                aria-current={active ? 'page' : false}
                onPress={() => {
                  press(tab)
                }}
                className={`relative inline-flex h-full w-tab cursor-pointer items-center justify-center rounded-full ${FOCUS} ${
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
        // Its room stays as the circle shrinks, so nothing beside it moves.
        <span className="flex size-dock shrink-0 items-center justify-center">
          <TooltipTrigger delay={TOOLTIP.delayMs} closeDelay={TOOLTIP.closeDelayMs}>
            <AriaButton
              aria-label={newLeaveLabel}
              onPress={newLeave}
              className={`dock-height pointer-events-auto inline-flex aspect-square cursor-pointer items-center justify-center rounded-full bg-action-solid text-on-action shadow-primary ${FOCUS}`}
            >
              <Plus aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.action} />
            </AriaButton>
            <NameTooltip>{newLeaveLabel}</NameTooltip>
          </TooltipTrigger>
        </span>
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
  const { press, nameOf, counted, newLeave } = useTabs(current)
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
        const { Icon, labelKey } = TABS[tab]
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
