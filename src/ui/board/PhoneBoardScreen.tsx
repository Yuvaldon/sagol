import type { CalendarDate } from '@contracts'
import { FEATURE_IDS } from '@config'
import { t } from '@i18n'
import { isInSight, useFeature, useRotationScope, useSavedViews, type Reach } from '@logic'
import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { formatDate } from '../patterns/dates'
import { useFocusMode } from '../shell/focusMode'
import { SavedViewsSheet } from '../shell/SavedViewsSheet'
import { ScreenHead } from '../shell/screens/ScreenHead'
import { useScreens } from '../shell/screens/screens'
import { useSideFrame } from '../shell/screens/sideBoard'
import { SideDock } from '../shell/screens/SideDock'
import { BoardOptions } from './BoardOptions'
import { ChosenConditions } from './ChosenConditions'
import { RoutineBand } from './RoutineBand'
import { TodayIcon } from './TodayIcon'
import { monthTitle } from './title'
import { useBoardView } from './views'

// The frame of a view of the board on a phone (D-511, G8): the month, large and alone at the start; at the end the way
// back to today and the options, always there and always in their places, at one size. No bell, no count, no arrow.
// Focus mode leaves the board alone with its month, and an X at the bottom, on the side a thumb does not rest on.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const TODAY_ICON = 24
const EXIT_ICON = 22

export interface PhoneBoardScreenProps {
  readonly today: CalendarDate
  /** A day of the month in sight. */
  readonly month: CalendarDate
  /** The days in sight, by the view's own range: the way back to today is there only once today is not (D-552). */
  readonly sight: Reach
  /** The month as a control, where the view has one; its name alone otherwise. */
  readonly title?: ReactNode
  readonly onToday: () => void
  /** Takes the room before "today", where the view puts what belongs to a marked day (D-515); NULL when it leaves. */
  readonly bindBeside?: ((element: HTMLElement | null) => void) | undefined
  /** What the view adds to the options. */
  readonly options?: ReactNode
  /** A calendar of one's own has nothing to sort, group or filter (D-536). */
  readonly plain?: boolean
  /** The view keeps a corner for the month where the board is the whole screen (D-565). */
  readonly corner?: boolean
  readonly children: ReactNode
}

export function PhoneBoardScreen({ today, month, sight, title, onToday, bindBeside, options, plain = false, corner = false, children }: PhoneBoardScreenProps) {
  const builds = useFeature(FEATURE_IDS.ruleBuilder)
  const focusMode = useFocusMode()
  const { view } = useBoardView()
  const saved = useSavedViews(view)
  const scope = useRotationScope()
  const [savedViews, setSavedViews] = useState(false)
  const screens = useScreens()
  const side = useSideFrame()
  const words = (
    <h2 className="sr-only" aria-live="polite">
      {monthTitle(month, today)}
    </h2>
  )
  const shownTitle = title ?? (
    <span aria-hidden className="truncate px-md text-month font-extrabold tracking-tight">
      {monthTitle(month, today)}
    </span>
  )
  const menu = (
    <BoardOptions
      view={view}
      phone
      phoneTop={options ?? null}
      onSavedViews={
        saved.available
          ? () => {
              setSavedViews(true)
            }
          : null
      }
    />
  )
  if (side && screens !== null) {
    return (
      <div className="relative flex h-full flex-col">
        {words}
        {corner ? null : <div className="side-title absolute start-none top-none z-3 flex w-above-bottom-bar justify-center">{shownTitle}</div>}
        {scope.ready && scope.none ? <RoutineBand /> : null}
        <div className={`below-bars relative min-h-none flex-1 ${corner ? '' : 'ps-above-bottom-bar'}`}>{children}</div>
        {/* The same way out as upright, in the same place. */}
        <AriaButton aria-label={t('workspace.focusExit')} className={`glass-regular absolute end-lg bottom-lg z-5 inline-flex size-tab cursor-pointer items-center justify-center rounded-full text-text ${FOCUS}`}>
          <X aria-hidden size={EXIT_ICON} />
        </AriaButton>
        <SideDock screens={screens} today={today} onToday={isInSight(sight, today) ? null : onToday} options={plain ? null : menu} names={view === 'timeline' && !plain} />
      </div>
    )
  }
  return (
    <div className="flex h-full flex-col">
      {focusMode.on ? null : screens !== null ? (
        <>
          {words}
          <ScreenHead
            screens={screens}
            today={today}
            title={shownTitle}
            options={plain ? null : menu}
            bindBeside={bindBeside}
            onToday={isInSight(sight, today) ? null : onToday}
            // The keyboard returns here when focus mode ends (D-301).
            bindFirst={focusMode.bind('control')}
          />
        </>
      ) : (
        <header className="flex h-head shrink-0 items-center justify-between ps-xs pe-sm">
          {words}
          {shownTitle}
          <div className="flex shrink-0 items-center">
            {bindBeside === undefined ? null : <span ref={bindBeside} className="contents" />}
            <AriaButton
              // The keyboard returns here when focus mode ends (D-301).
              ref={focusMode.bind('control')}
              // The number on the icon is part of its name, so what is seen can be said (WCAG 2.5.3).
              aria-label={[t('workspace.today'), formatDate(today, 'day')].join(' ')}
              onPress={onToday}
              className={`inline-flex size-tab cursor-pointer items-center justify-center rounded-full text-text data-pressed:bg-inner ${FOCUS}`}
            >
              <TodayIcon today={today} size={TODAY_ICON} />
            </AriaButton>
            {menu}
          </div>
        </header>
      )}
      {plain || focusMode.on || builds ? null : <ChosenConditions phone />}
      {scope.ready && scope.none ? <RoutineBand /> : null}
      <div className="below-bars relative min-h-none flex-1">{children}</div>
      {focusMode.on ? (
        <AriaButton
          ref={focusMode.bind('restore')}
          aria-label={t('workspace.focusExit')}
          onPress={focusMode.leave}
          className={`glass-regular absolute end-lg bottom-lg z-5 inline-flex size-tab cursor-pointer items-center justify-center rounded-full text-text ${FOCUS}`}
        >
          <X aria-hidden size={EXIT_ICON} />
        </AriaButton>
      ) : null}
      {savedViews ? (
        <SavedViewsSheet
          onClose={() => {
            setSavedViews(false)
          }}
        />
      ) : null}
    </div>
  )
}
