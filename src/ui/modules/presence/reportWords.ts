import { DAY_REPORT, type DayReportGroup } from '@config'
import type { CalendarDate } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, type ReportEntry, type ReportScope, type ReportWords } from '@logic'
import { TEXT_SEPARATOR } from '../../board/labels'
import { formatDate } from '../../patterns/dates'

// The words of the day report (D-195, D-196, D-504), shared by the drawer, the text copy and the image. Pure.

export const GROUP_KEYS: Record<DayReportGroup, I18nKey> = {
  present: 'presence.groups.present',
  home: 'presence.groups.home',
  left: 'presence.groups.left',
  returned: 'presence.groups.returned',
}

const { separator: SEPARATOR, details: DETAILS } = DAY_REPORT.text

/**
 * What stands beside a name: for who left on the day, why, while the reasons show, and that they come back on it.
 * Empty for anyone else.
 */
export function entryDetails(entry: ReportEntry, withReasons: boolean): string {
  if (!entry.leaving) return ''
  return [...(withReasons ? entry.why : []), ...(entry.returning ? [t('presence.backSameDay')] : [])].join(TEXT_SEPARATOR)
}

/** The unit the report is of, by name. */
export function scopeName(scope: ReportScope): string {
  return scope.units.find((row) => row.unit.id === scope.unitId)?.unit.name ?? t('workspace.wholeOrganization')
}

export function reportWords(scope: string): ReportWords {
  return {
    title: [t('presence.title'), scope].join(SEPARATOR),
    date: (date: CalendarDate) => formatDate(date, 'full'),
    group: (group, size) => `${t(GROUP_KEYS[group])} (${String(size)})`,
    entry: (entry, withReasons) => {
      const details = entryDetails(entry, withReasons)
      return details === '' ? fullName(entry.soldier) : `${fullName(entry.soldier)}${DETAILS}${details}`
    },
  }
}
