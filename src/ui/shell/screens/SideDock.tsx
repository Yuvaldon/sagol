import { FOCUS_MODE, SHELL } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useOverlayLayer, useShellPlace } from '@logic'
import { Calendar, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useEscape } from '../../board/escape'
import { TodayIcon } from '../../board/TodayIcon'
import { formatDate } from '../../patterns/dates'
import { AddCapsule } from './AddCapsule'
import { useAskedHere } from './askedHere'
import type { Screens } from './screens'
import { WhoSwitch } from './WhoSwitch'

// What a phone on its side keeps of the head and the bar (D-565, D-594), in one rail at the board's start: whose calendar it is in its
// middle, and a circle at its foot. A press opens the circle up the rail, as the bar is upright: the destinations, and over them
// a new request, the way back to today and the options. A press anywhere else folds it. Whose calendar it is never moves and is
// never covered: its room ends where the longest menu does.

const TODAY_ICON = 24
const WORD = ' '
const CAPSULE = 'pointer-events-auto flex flex-col-reverse items-center rounded-full bg-surface shadow-float'
const BUTTON = 'rail-step inline-flex cursor-pointer items-center justify-center rounded-full outline-focus -outline-offset-2 data-focus-visible:outline-2'

export interface SideDockProps {
  readonly screens: Screens
  readonly today: CalendarDate
  /** NULL while today is in sight. */
  readonly onToday: (() => void) | null
  readonly options: ReactNode
  /** The view has names of its own where the rail is, so whose calendar it is has no room there. */
  readonly named: boolean
}

export function SideDock({ screens, today, onToday, options, named }: SideDockProps) {
  const place = useShellPlace()
  const asked = useAskedHere()
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLElement>(null)
  const fold = useCallback(() => {
    setOpen(false)
  }, [])
  useOverlayLayer(open, fold)
  useEscape(open, fold)
  useEffect(() => {
    if (!open) return undefined
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Element)) return
      // What it opened over the board (the options, the form) is its own.
      if (bar.current?.contains(event.target) === true || event.target.closest(FOCUS_MODE.overlay) !== null || document.querySelector(FOCUS_MODE.overlay) !== null) return
      setOpen(false)
    }
    // On its way down: a button keeps a press to itself on its way up.
    document.addEventListener('pointerdown', outside, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
    }
  }, [open])
  const adds = asked !== null && screens.requests ? asked : null
  return (
    <div className="side-rail pointer-events-none absolute inset-safe z-5" data-open={open} data-longest={onToday !== null && options !== null}>
      {named ? null : (
        <div className="rail-who absolute flex items-center justify-center">
          <span className="pointer-events-auto inline-flex max-w-full">
            <WhoSwitch whose={screens.whose} upright />
          </span>
        </div>
      )}
      <nav ref={bar} aria-label={t('workspace.navigation')} className="absolute start-lg bottom-lg flex flex-col-reverse items-start gap-sm">
        {open ? (
          <>
            <div className={CAPSULE}>
              <AriaButton autoFocus aria-label={t('workspace.board')} aria-current="page" onPress={fold} className={`${BUTTON} bg-dock-active text-action-solid`}>
                <Calendar aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.active} />
              </AriaButton>
              {screens.whose.both ? (
                <AriaButton
                  aria-label={t('screens.people')}
                  onPress={() => {
                    place.openTab('manage')
                  }}
                  className={`${BUTTON} text-text-muted`}
                >
                  <Users aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.idle} />
                </AriaButton>
              ) : null}
            </div>
            {adds === null && onToday === null && options === null ? null : (
              <div className={CAPSULE}>
                {adds === null ? null : <AddCapsule {...adds} plain className="rail-step" />}
                {onToday === null ? null : (
                  <AriaButton
                    // The number on the icon is part of its name, so what is seen can be said (WCAG 2.5.3).
                    aria-label={[t('workspace.today'), formatDate(today, 'day')].join(WORD)}
                    onPress={() => {
                      onToday()
                      fold()
                    }}
                    className={`${BUTTON} text-text`}
                  >
                    <TodayIcon today={today} size={TODAY_ICON} />
                  </AriaButton>
                )}
                {options === null ? null : <span className="rail-step inline-flex items-center justify-center">{options}</span>}
              </div>
            )}
          </>
        ) : (
          <>
            <div className={CAPSULE}>
              <AriaButton
                aria-label={t('screens.openBar')}
                aria-expanded={false}
                onPress={() => {
                  setOpen(true)
                }}
                className={`${BUTTON} text-action-solid`}
              >
                <Calendar aria-hidden size={SHELL.tabIconPx} strokeWidth={SHELL.tabStroke.active} />
              </AriaButton>
            </div>
            {/* Days were marked: the way to ask for them is at hand, over the circle and over no day. Opened, the circle holds it. */}
            {adds === null || adds.days.start_date === adds.days.end_date ? null : <AddCapsule {...adds} plain main className="size-tab shrink-0" />}
          </>
        )}
      </nav>
    </div>
  )
}
