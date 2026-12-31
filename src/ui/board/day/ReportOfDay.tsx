import { DAY_REPORT_GROUPS, DEVICE_KEYS } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { fullName, reportGroups, reportText, useDeviceFlag, useReportOfDay } from '@logic'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { CopyActions } from '../../modules/presence/CopyActions'
import { imageLines } from '../../modules/presence/reportImage'
import { entryDetails, GROUP_KEYS, reportWords, scopeName } from '../../modules/presence/reportWords'

// "דוח 1" of one day in its place (D-536), the same among the people and under the calendar: the report's four groups of
// names, and the button that copies them as they are sent (D-504). The day is whoever shows it's to choose.

export function ReportOfDay({ day }: { readonly day: CalendarDate }) {
  const loaded = useReportOfDay(day)
  const withoutReasons = useDeviceFlag(DEVICE_KEYS.dayReportWithoutReasons)
  if (loaded.status === 'failed') return <FailureNotice error={loaded.error} />
  if (loaded.status === 'loading') return <LoadingNotice />
  const { report, scope } = loaded.value
  const [told] = report?.days ?? []
  if (report === null || told === undefined) return <p className="py-sm text-body text-text-muted">{t('presence.notReportable')}</p>
  const groups = reportGroups(told)
  const words = reportWords(scopeName(scope))
  const withReasons = !withoutReasons.value
  return (
    <div className="flex flex-col gap-lg">
      <CopyActions
        text={() => reportText(report, words, withReasons)}
        lines={() => imageLines(report, words, withReasons)}
        firstDay={day}
        title={t('presence.title')}
        copyKey="presence.copy"
        imageKey={null}
        flat
      />
      {told.counts.total === 0 ? <p className="text-body text-text-muted">{t('presence.nobody')}</p> : null}
      {DAY_REPORT_GROUPS.filter((group) => groups[group].length > 0).map((group) => (
        <section key={group} data-group={group} aria-label={t(GROUP_KEYS[group])} className="flex flex-col">
          <h4 className="sticky top-none z-2 flex h-bar items-center gap-xs bg-canvas text-body font-bold">
            {t(GROUP_KEYS[group])}
            <span className="font-semibold text-text-muted tabular-nums">{groups[group].length}</span>
            {/* What passes under the heading fades, and only while something does (S11). */}
            <span aria-hidden className="board-under fade-down pointer-events-none absolute inset-x-none top-full bg-canvas" />
          </h4>
          <ul className="flex flex-col divide-y divide-divider">
            {groups[group].map((entry) => {
              const details = entryDetails(entry, withReasons)
              return (
                <li key={entry.soldier.id} className="flex min-h-touch items-center justify-between gap-md">
                  <span className="min-w-none truncate text-heading">{fullName(entry.soldier)}</span>
                  {details === '' ? null : <span className="max-w-list shrink-0 truncate text-small text-text-muted">{details}</span>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
