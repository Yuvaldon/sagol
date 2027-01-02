import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { Button as AriaButton } from 'react-aria-components'
import { MonthWords } from './MonthWords'
import { monthTitle } from './title'

/** The month above a phone's calendar (D-518): a press opens its year, and another goes back. */
export function YearTitle({ month, today, open, onOpen, small = false }: { readonly small?: boolean; readonly month: CalendarDate; readonly today: CalendarDate; readonly open: boolean; readonly onOpen: () => void }) {
  const title = monthTitle(month, today)
  return (
    <AriaButton
      aria-label={[title, t('board.jump')].join(', ')}
      aria-expanded={open}
      onPress={onOpen}
      className={`inline-flex h-tab min-w-none cursor-pointer items-center rounded-full ${small ? 'px-xs text-heading' : 'px-md text-month'} font-extrabold tracking-tight outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner`}
    >
      <MonthWords month={month} today={today} />
    </AriaButton>
  )
}
