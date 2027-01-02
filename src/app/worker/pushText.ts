import { CALENDAR_DATE_ZONE, DATE_FORMATS, DATE_LOCALE, PANEL_IDS, ROUTES, SEARCH_PARAMS, type PageId } from '@config'
import { NotificationKind, PUSH_MESSAGE, type CalendarDate, type PushOutcome, type PushPayload } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { DateFormatter, getDayOfWeek, parseDate } from '@internationalized/date'

// One push as the notification the phone shows (D-357, D-359). The payload holds facts only; the words come from
// `i18n`. Days are written absolutely (the leave's own days), never "tomorrow": a notification may be read days later.
// The worker cannot load `ui`, so it writes the days itself, the same way as `daysSpanText` of
// `ui/patterns/dates.ts`.

const LINE_SEPARATOR = ' · '
const WORD_SEPARATOR = ' '
/** The tag of the one "requests await you" notification, so a second one replaces the first. */
const AWAITING_TAG = NotificationKind.enum.awaiting_me

const ONE: Readonly<Record<PushOutcome, I18nKey>> = {
  created: 'notifications.push.created',
  approved: 'notifications.push.approved',
  rejected: 'notifications.push.rejected',
  cancelled: 'notifications.push.cancelled',
  rescheduled: 'notifications.push.rescheduled',
  reopened: 'notifications.push.reopened',
  comment: 'notifications.push.comment',
  change_approved: 'notifications.push.change_approved',
  change_declined: 'notifications.push.change_declined',
}
const MANY: Readonly<Record<PushOutcome, I18nKey>> = {
  created: 'notifications.push.createdMany',
  approved: 'notifications.push.approvedMany',
  rejected: 'notifications.push.rejectedMany',
  cancelled: 'notifications.push.cancelledMany',
  rescheduled: 'notifications.push.rescheduledMany',
  reopened: 'notifications.push.reopenedMany',
  comment: 'notifications.push.commentMany',
  change_approved: 'notifications.push.change_approvedMany',
  change_declined: 'notifications.push.change_declinedMany',
}

export interface PushNotice {
  readonly title: string
  readonly body: string
  /** One notification per leave: a later push about it replaces the earlier. */
  readonly tag: string
  /** Where a tap opens the app. */
  readonly url: string
}

/** The page of "היום" that lists what waits for the actor. */
const REQUESTS_PAGE: PageId = 'requests'

const WEEKDAY_KEYS: readonly I18nKey[] = ['weekdays.sunday', 'weekdays.monday', 'weekdays.tuesday', 'weekdays.wednesday', 'weekdays.thursday', 'weekdays.friday', 'weekdays.saturday']
const SUNDAY = 'sun'
const SPAN = ' - '

function dayText(date: CalendarDate): string {
  const key = WEEKDAY_KEYS[getDayOfWeek(parseDate(date), DATE_LOCALE, SUNDAY)]
  const formatter = new DateFormatter(DATE_LOCALE, { ...DATE_FORMATS.dayMonthDigits, timeZone: CALENDAR_DATE_ZONE })
  return [...(key === undefined ? [] : [t(key)]), formatter.format(parseDate(date).toDate(CALENDAR_DATE_ZONE))].join(WORD_SEPARATOR)
}

/** The leave's days the way `ui` writes them (D-531): one day, or its first and last (`שישי 22.1 - שבת 23.1`). */
export function daysText(start: CalendarDate, end: CalendarDate): string {
  return start === end ? dayText(start) : [dayText(start), dayText(end)].join(SPAN)
}

function urlOf(panel: string, entity: string | null): string {
  const search = new URLSearchParams({ [SEARCH_PARAMS.panel]: panel })
  if (entity !== null) search.set(SEARCH_PARAMS.entity, entity)
  return `${ROUTES.workspace}?${search.toString()}`
}

export function pushNotice(payload: PushPayload, staging: boolean): PushNotice {
  const title = t(staging ? 'app.stagingName' : 'app.name')
  if (payload.kind === PUSH_MESSAGE) {
    // Its words wait in the app, which opens on them (D-576).
    return { title, body: t('notifications.push.message') + payload.author_name, tag: PUSH_MESSAGE, url: ROUTES.workspace }
  }
  const days = daysText(payload.start_date, payload.end_date)
  const many = payload.count > 1
  if (payload.kind === NotificationKind.enum.my_request) {
    return {
      title,
      body: many ? [String(payload.count), t(MANY[payload.outcome])].join(WORD_SEPARATOR) : [t(ONE[payload.outcome]), days].join(LINE_SEPARATOR),
      tag: payload.leave_id,
      url: urlOf(PANEL_IDS.leaves, payload.leave_id),
    }
  }
  if (many) {
    return {
      title,
      body: [String(payload.count), t('notifications.push.awaitingMany')].join(WORD_SEPARATOR),
      tag: AWAITING_TAG,
      // What waits is listed in one place: the page of requests of "היום" (D-474).
      url: `${ROUTES.workspace}?${new URLSearchParams({ [SEARCH_PARAMS.page]: REQUESTS_PAGE }).toString()}`,
    }
  }
  return {
    title,
    body: [t('notifications.push.awaitingOne') + payload.soldier_name, days].join(LINE_SEPARATOR),
    tag: payload.leave_id,
    url: urlOf(PANEL_IDS.leaves, payload.leave_id),
  }
}
