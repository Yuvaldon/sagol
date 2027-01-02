import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { Button as AriaButton } from 'react-aria-components'
import { MonthWords } from './MonthWords'
import { monthTitle } from './title'

// The month above a phone's calendar (D-518): a press opens its year, and another goes back.

export interface YearTitleProps {
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly open: boolean
  /** At the top of the rail, where the board is the whole screen (D-594). */
  readonly small?: boolean
  readonly onOpen: () => void
}

export function YearTitle({ month, today, open, small = false, onOpen }: YearTitleProps) {
  const title = monthTitle(month, today)
  return (
    <AriaButton
      aria-label={[title, t('board.jump')].join(', ')}
      aria-expanded={open}
      onPress={onOpen}
      className={`inline-flex min-w-none cursor-pointer items-center font-extrabold tracking-tight outline-focus -outline-offset-2 data-focus-visible:outline-2 ${small ? 'press-room text-heading' : 'h-tab rounded-full px-md text-month data-pressed:bg-inner'}`}
    >
      <MonthWords month={month} today={today} />
    </AriaButton>
  )
}
