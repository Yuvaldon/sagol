import type { CalendarDate } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { formatDate } from '../patterns/dates'

/** The board's title (the handoff's board spec, §2): the month's name; another year's month names its year too. */
export function monthTitle(month: CalendarDate, today: CalendarDate | null): string {
  return today !== null && today.slice(0, 4) === month.slice(0, 4) ? formatDate(month, 'month') : formatDate(month, 'monthYear')
}

const WEEKS: Readonly<Record<number, I18nKey>> = { 7: 'workspace.ranges.week', 14: 'workspace.ranges.two_weeks' }

/** How many days are in sight, in a word: a week, two weeks, or the number itself (D-563). */
export function rangeWords(days: number): string {
  const named = WEEKS[days]
  return named === undefined ? [String(days), t('request.daysWord')].join(' ') : t(named)
}
