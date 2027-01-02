import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { TodayIcon } from '../../board/TodayIcon'
import { formatDate } from '../../patterns/dates'
import { ProfileMenu } from './ProfileMenu'
import type { Screens } from './screens'
import { WhoSwitch } from './WhoSwitch'

// The head of the calendar in the pilot's two screens (D-536): at the start the options of the view and the month (D-552), in
// the middle whose calendar it is, and at the end the profile, with the way back to today beside it once today is out of sight.
// The same places in every view: what is not there leaves its place empty.

const TODAY_ICON = 24

export interface ScreenHeadProps {
  readonly screens: Screens
  readonly today: CalendarDate
  readonly title: ReactNode
  readonly options: ReactNode
  /** Takes the middle, for what a marked day brings with it. */
  readonly bindBeside?: ((element: HTMLElement | null) => void) | undefined
  /** NULL while today is in sight. */
  readonly onToday: (() => void) | null
  /** Takes the first control of the head, which is always there. */
  readonly bindFirst: (element: HTMLButtonElement | null) => void
}

export function ScreenHead({ screens, today, title, options, bindBeside, onToday, bindFirst }: ScreenHeadProps) {
  const start = useRef<HTMLDivElement>(null)
  /** The keyboard was on the way back to today, which goes as it arrives. */
  const held = useRef(false)
  const away = onToday !== null
  useLayoutEffect(() => {
    const first = start.current?.querySelector('button') ?? null
    bindFirst(first)
    if (!away && held.current) {
      held.current = false
      // Gone from under the keyboard: it goes on from the head's first control.
      if (document.activeElement === document.body) first?.focus()
    }
    return () => {
      bindFirst(null)
    }
  }, [away, bindFirst])
  return (
    <header className="screen-head h-head shrink-0 px-xs">
      <div ref={start} className="flex min-w-none items-center justify-self-start">
        {options}
        {title}
      </div>
      <div className="flex min-w-none items-center justify-center">
        {bindBeside === undefined ? null : <span ref={bindBeside} data-beside="" className="contents" />}
        <span className="gives-way flex min-w-none">
          <WhoSwitch whose={screens.whose} />
        </span>
      </div>
      <div className="flex items-center justify-self-end">
        {onToday === null ? (
          <span aria-hidden className="size-touch shrink-0" />
        ) : (
          <AriaButton
            // The number on the icon is part of its name, so what is seen can be said (WCAG 2.5.3).
            aria-label={[t('workspace.today'), formatDate(today, 'day')].join(' ')}
            onPress={() => {
              held.current = true
              onToday()
            }}
            className="inline-flex transition-opacity duration-ui ease-standard starting:opacity-0 size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner"
          >
            <TodayIcon today={today} size={TODAY_ICON} />
          </AriaButton>
        )}
        <ProfileMenu identity={screens.identity} />
      </div>
    </header>
  )
}
