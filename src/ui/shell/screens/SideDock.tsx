import { FOCUS_MODE, SHELL } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useOverlayLayer, useShellPlace } from '@logic'
import { Calendar, Plus, Users } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useEscape } from '../../board/escape'
import { TodayIcon } from '../../board/TodayIcon'
import { formatDate } from '../../patterns/dates'
import { AddCapsule } from './AddCapsule'
import { useAskedHere } from './askedHere'
import type { Screens } from './screens'
import { WhoSwitch } from './WhoSwitch'

// What a phone on its side keeps of the head and the bar (D-565): one circle at the foot of the names. A press opens it into a
// column, up the rail, of its destinations, a new request, the way back to today and the options; a press anywhere else folds it.

const TODAY_ICON = 24
const WORD = ' '
const CAPSULE = 'pointer-events-auto flex flex-col-reverse items-center rounded-full bg-surface shadow-float'
const BUTTON = 'rail-step inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full outline-focus -outline-offset-2 data-focus-visible:outline-2'

type Steps = CSSProperties & Record<'--steps', number>

export interface SideDockProps {
  readonly screens: Screens
  readonly today: CalendarDate
  /** NULL while today is in sight. */
  readonly onToday: (() => void) | null
  readonly options: ReactNode
  /** The names stand in the rail (the timeline): whose board it is waits for the phone to stand upright. */
  readonly names: boolean
}

export function SideDock({ screens, today, onToday, options, names }: SideDockProps) {
  const place = useShellPlace()
  const asked = useAskedHere()
  const [open, setOpen] = useState(false)
  const ranged = asked !== null && asked.days.start_date !== asked.days.end_date
  const bar = useRef<HTMLElement>(null)
  const steps: Steps = { '--steps': (screens.whose.both ? 2 : 1) + (asked === null || !screens.requests ? 0 : 1) + (onToday === null ? 0 : 1) + (options === null ? 0 : 1) }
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
  return (
    <div className="side-rail pointer-events-none absolute inset-safe z-5" style={steps} data-five={onToday !== null && options !== null}>
      {names ? null : (
        <span className="rail-who pointer-events-none absolute flex items-center justify-center">
          <span className="icon-switch-upright pointer-events-auto inline-flex">
            <WhoSwitch whose={screens.whose} />
          </span>
        </span>
      )}
      <nav ref={bar} aria-label={t('workspace.navigation')} className="pointer-events-none absolute start-lg bottom-lg flex flex-col items-start gap-sm">
        {/* A range was picked: the way to ask for it stands at hand, over the circle and over no day. */}
        {ranged && !open && asked !== null && screens.requests ? (
          <span className="pointer-events-auto relative inline-flex rounded-full bg-action-solid text-on-action shadow-float">
            <AddCapsule {...asked} plain className="size-tab shrink-0 opacity-0" />
            <Plus aria-hidden size={24} strokeWidth={SHELL.tabStroke.action} className="pointer-events-none absolute inset-none m-auto" />
          </span>
        ) : null}
        {open ? (
          <span className="flex flex-col-reverse items-start gap-sm">
            <span className={CAPSULE}>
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
            </span>
            <span className={CAPSULE}>
              {asked === null || !screens.requests ? null : <AddCapsule {...asked} plain className="rail-step shrink-0" />}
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
              {options === null ? null : <span className="rail-step inline-flex shrink-0 items-center justify-center">{options}</span>}
            </span>
          </span>
        ) : (
          <span className={CAPSULE}>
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
          </span>
        )}
      </nav>
    </div>
  )
}
