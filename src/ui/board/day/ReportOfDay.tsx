import { DAY_REPORT_GROUPS, DEVICE_KEYS, type DayReportGroup } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { fullName, reportGroups, reportText, useDeviceFlag, useReportOfDay, useReportsBeside } from '@logic'
import { ArrowDownRight, ArrowUpLeft, House, User, type LucideIcon } from 'lucide-react'
import { SectionTitle } from '../../kit/SectionTitle'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { CopyActions } from '../../modules/presence/CopyActions'
import { imageLines } from '../../modules/presence/reportImage'
import { entryDetails, GROUP_KEYS, reportWords, scopeName } from '../../modules/presence/reportWords'

// "דוח 1" of one day in its place (D-536), the same among the people and under the calendar: the report's four groups of
// names, and the button that copies them as they are sent (D-504). The day is whoever shows it's to choose.

/** The signs of the groups: the ones a day's movements have, and one for who is here and who is home. */
const SIGNS: Readonly<Record<DayReportGroup, { readonly Icon: LucideIcon; readonly look: string }>> = {
  present: { Icon: User, look: 'bg-board-present text-on-board-present' },
  home: { Icon: House, look: 'bg-board-away text-text' },
  left: { Icon: ArrowUpLeft, look: 'bg-board-away text-text' },
  returned: { Icon: ArrowDownRight, look: 'bg-board-present text-on-board-present' },
}

export function ReportOfDay({ day }: { readonly day: CalendarDate }) {
  const loaded = useReportOfDay(day)
  useReportsBeside(day, loaded.status === 'ready')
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
          <h4 className="sticky top-none z-2 flex h-bar items-center gap-sm bg-canvas text-body font-bold">
            <SectionTitle {...SIGNS[group]} size="list">
              {t(GROUP_KEYS[group])}
            </SectionTitle>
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
