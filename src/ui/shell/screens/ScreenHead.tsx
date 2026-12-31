import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import type { ReactNode, Ref } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { TodayIcon } from '../../board/TodayIcon'
import { formatDate } from '../../patterns/dates'
import { ProfileMenu } from './ProfileMenu'
import type { Screens } from './screens'
import { WhoSwitch } from './WhoSwitch'

// The head of the calendar in the pilot's two screens (D-536): at the start the month and the options of the view, in the
// middle whose calendar it is, and at the end the way back to today and the profile. The same places in every view.

const TODAY_ICON = 24

export interface ScreenHeadProps {
  readonly screens: Screens
  readonly today: CalendarDate
  readonly title: ReactNode
  readonly options: ReactNode
  /** Takes the middle, for what a marked day brings with it. */
  readonly bindBeside?: ((element: HTMLElement | null) => void) | undefined
  readonly onToday: () => void
  readonly todayRef?: Ref<HTMLButtonElement>
}

export function ScreenHead({ screens, today, title, options, bindBeside, onToday, todayRef }: ScreenHeadProps) {
  return (
    <header className="screen-head h-head shrink-0 px-xs">
      <div className="flex min-w-none items-center justify-self-start">
        {title}
        {options}
      </div>
      <div className="flex min-w-none items-center justify-center">
        {bindBeside === undefined ? null : <span ref={bindBeside} data-beside="" className="contents" />}
        <span className="gives-way flex min-w-none">
          <WhoSwitch whose={screens.whose} />
        </span>
      </div>
      <div className="flex items-center justify-self-end">
        <AriaButton
          ref={todayRef}
          // The number on the icon is part of its name, so what is seen can be said (WCAG 2.5.3).
          aria-label={[t('workspace.today'), formatDate(today, 'day')].join(' ')}
          onPress={onToday}
          className="inline-flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full text-text outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner"
        >
          <TodayIcon today={today} size={TODAY_ICON} />
        </AriaButton>
        <ProfileMenu identity={screens.identity} />
      </div>
    </header>
  )
}
