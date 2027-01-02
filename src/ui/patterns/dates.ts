import { CALENDAR_DATE_ZONE, DATE_FORMATS, DATE_LOCALE, type DateFormat } from '@config'
import type { CalendarDate, Timestamp } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { DateFormatter, getDayOfWeek, parseAbsolute, parseDate } from '@internationalized/date'

// A stored day as text (D-042, D-074). A calendar day has no time zone, so it is read and written in
// the same one, and the day never shifts.

function formatterOf(format: DateFormat): DateFormatter {
  return new DateFormatter(DATE_LOCALE, { ...DATE_FORMATS[format], timeZone: CALENDAR_DATE_ZONE })
}

export function formatDate(date: CalendarDate, format: DateFormat = 'numeric'): string {
  return formatterOf(format).format(parseDate(date).toDate(CALENDAR_DATE_ZONE))
}

/** A stored moment as its day and time in a time zone, the organization's (D-083, D-119). */
export function formatInstant(at: Timestamp, timeZone: string, format: DateFormat = 'dayMonthTime'): string {
  return new DateFormatter(DATE_LOCALE, { ...DATE_FORMATS[format], timeZone }).format(parseAbsolute(at, timeZone).toDate())
}

const WEEKDAY_KEYS: readonly I18nKey[] = ['weekdays.sunday', 'weekdays.monday', 'weekdays.tuesday', 'weekdays.wednesday', 'weekdays.thursday', 'weekdays.friday', 'weekdays.saturday']
const SUNDAY = 'sun'
const WORD = ' '
const SPAN = ' - '

/** A day by its weekday and date: `שישי 22.1`. */
export function dayText(date: CalendarDate): string {
  const key = WEEKDAY_KEYS[getDayOfWeek(parseDate(date), DATE_LOCALE, SUNDAY)]
  return [...(key === undefined ? [] : [t(key)]), formatDate(date, 'dayMonthDigits')].join(WORD)
}

/** The days of a leave, the one way they are written wherever a leave shows (D-531): `שישי 22.1 - שבת 23.1`, or one day once. */
export function daysSpanText(first: CalendarDate, last: CalendarDate): string {
  return first === last ? dayText(first) : [dayText(first), dayText(last)].join(SPAN)
}

/** The same days in little room, a letter for the weekday (D-533): `ג׳ 12.1 - ה׳ 14.1`. */
export function daysShortText(first: CalendarDate, last: CalendarDate): string {
  const text = (day: CalendarDate) => [formatDate(day, 'weekdayNarrow'), formatDate(day, 'dayMonthDigits')].join(WORD)
  return first === last ? text(first) : [text(first), text(last)].join(SPAN)
}

/** Two stored days as one range, the way the locale writes it (`8–14 בנוב׳`). */
export function formatDateRange(from: CalendarDate, to: CalendarDate, format: DateFormat = 'dayMonth'): string {
  return formatterOf(format).formatRange(parseDate(from).toDate(CALENDAR_DATE_ZONE), parseDate(to).toDate(CALENDAR_DATE_ZONE))
}
