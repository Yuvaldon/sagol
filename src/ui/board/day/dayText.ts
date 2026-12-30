import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { formatDate } from '../../patterns/dates'

/** A day in a line of its own, "יום חמישי 7.1", and today by its name first. */
export function dayText(day: CalendarDate, today?: CalendarDate): string {
  const text = [formatDate(day, 'weekdayLong'), formatDate(day, 'dayMonthDigits')].join(' ')
  return day === today ? [t('board.todayTag'), text].join(', ') : text
}
