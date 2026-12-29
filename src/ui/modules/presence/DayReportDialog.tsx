import { DAY_REPORT, DAY_REPORT_GROUPS, DEVICE_KEYS, FEATURE_IDS, PANEL_IDS, type DayReportGroup } from '@config'
import type { AppError, CalendarDate, ChangeSeq, UnitId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import {
  fullName,
  reportGroups,
  reportText,
  unitFilterOf,
  useConfirmDayReport,
  useDayReport,
  useDayViolations,
  useDeviceFlag,
  useFeature,
  useModuleAccess,
  usePanel,
  usePresenceDay,
  useReportConfirmations,
  useReportScope,
  type ConfirmationSummary,
  type DayConfirmations,
  type DayReport,
  type ReportDay,
  type ReportEntry,
  type ReportScope,
  type ReportSection,
  type SectionConfirmation,
} from '@logic'
import { CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useMemo, useState } from 'react'
import { PersonRow } from '../../kit/PersonRow'
import { StopDrawer } from '../../kit/StopDrawer'
import { groupLabel } from '../../board/labels'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { RuleViolations } from '../../patterns/rules/RuleViolations'
import { formatDate, formatDateRange } from '../../patterns/dates'
import { Button, IconButton } from '../../primitives/Button'
import { DateField } from '../../primitives/DateField'
import { SelectField, type SelectOption } from '../../primitives/SelectField'
import { SwitchField } from '../../primitives/SwitchField'
import { CopyActions } from './CopyActions'
import { imageLines } from './reportImage'
import { entryDetails, GROUP_KEYS, reportWords } from './reportWords'

// The day report (D-193 … D-196, D-504): a drawer on the URL's day, of the unit chosen in it. A plain list of names in
// four groups, the same one that is copied and sent: who is on base, at home, left on the day and came back on it.
// Where units confirm their report, each unit's line follows the list, and the owner reads the tally (D-293).

/** The unit the report is of, by name. */
function scopeName(scope: ReportScope): string {
  return scope.units.find((row) => row.unit.id === scope.unitId)?.unit.name ?? t('workspace.wholeOrganization')
}

const EVERYONE_OPTION: SelectOption<UnitId | null> = { key: 'everyone', label: { key: 'workspace.wholeOrganization' }, value: null }

function UnitField({ scope, onChoose }: { readonly scope: ReportScope; readonly onChoose: (unitId: UnitId | null) => void }) {
  const options = [
    EVERYONE_OPTION,
    ...scope.units.map(({ unit, depth }): SelectOption<UnitId | null> => ({ key: unit.id, label: { text: unit.name }, value: unit.id, depth })),
  ]
  // One unit in sight leaves nothing to choose.
  if (scope.units.length < 2) return null
  return <SelectField<UnitId | null> labelKey="presence.unit" name="unit" value={scope.unitId} options={options} onChange={onChoose} error={null} />
}

function Names({
  group,
  entries,
  withReasons,
  level,
}: {
  readonly group: DayReportGroup
  readonly entries: readonly ReportEntry[]
  readonly withReasons: boolean
  readonly level: 3 | 4
}) {
  const id = useId()
  const GroupHeading = level === 3 ? 'h3' : 'h4'
  if (entries.length === 0) return null
  return (
    <section aria-labelledby={id} className="flex flex-col">
      <GroupHeading id={id} className="flex items-baseline gap-xs text-heading font-bold">
        {t(GROUP_KEYS[group])} <span className="text-body font-semibold text-text-muted tabular-nums">{entries.length}</span>
      </GroupHeading>
      <ul className="flex flex-col">
        {entries.map((entry) => (
          <li key={entry.soldier.id}>
            <PersonRow name={fullName(entry.soldier)} detail={entryDetails(entry, withReasons) || undefined} />
          </li>
        ))}
      </ul>
    </section>
  )
}

const STATUS = {
  confirmed: { key: 'presence.statusConfirmed', tone: 'text-status-approved' },
  not_yet: { key: 'presence.statusNotYet', tone: 'text-text-muted' },
  changed_since: { key: 'presence.statusChanged', tone: 'text-status-pending-text' },
} as const satisfies Record<SectionConfirmation['status'], { readonly key: I18nKey; readonly tone: string }>

/**
 * Where a unit's section stands, and the button for who may confirm it now; while the view filter hides some of its
 * soldiers, a line says confirming needs the full list instead (D-293).
 */
function Confirmation({
  confirmation,
  date,
  seenSeq,
  confirm,
}: {
  readonly confirmation: SectionConfirmation
  readonly date: CalendarDate
  readonly seenSeq: ChangeSeq
  readonly confirm: Confirm
}) {
  const status = STATUS[confirmation.status]
  const open = confirmation.status !== 'confirmed'
  return (
    <div className="flex min-h-control flex-wrap items-center gap-sm border-t border-line px-sm py-2xs">
      <span className={`min-w-none flex-1 text-label font-semibold ${status.tone}`}>{t(status.key)}</span>
      {open && confirmation.needsFullList ? (
        <p className="w-full text-micro text-text-muted">{t('presence.confirmNeedsFullList')}</p>
      ) : null}
      {open && confirmation.canConfirm ? (
        <Button
          isDisabled={confirm.isPending}
          onPress={() => {
            void confirm.run(confirmation.unitId, date, seenSeq)
          }}
        >
          <CheckCheck aria-hidden size={14} />
          {t(confirmation.status === 'not_yet' ? 'presence.confirm' : 'presence.confirmAgain')}
        </Button>
      ) : null}
    </div>
  )
}

/** One unit's line under the list, where units confirm their report (D-293). */
function UnitLine({
  section,
  level,
  date,
  confirmation,
  seenSeq,
  confirm,
}: {
  readonly section: ReportSection
  readonly level: 3 | 4
  readonly date: CalendarDate
  readonly confirmation: SectionConfirmation
  readonly seenSeq: ChangeSeq
  readonly confirm: Confirm
}) {
  const UnitHeading = level === 3 ? 'h3' : 'h4'
  return (
    <section className="flex flex-col rounded-card border border-divider-strong bg-surface">
      <UnitHeading className="truncate px-sm py-xs text-name font-bold">{groupLabel(section.label)}</UnitHeading>
      <Confirmation confirmation={confirmation} date={date} seenSeq={seenSeq} confirm={confirm} />
    </section>
  )
}

/** "N of M confirmed", how many changed since, and how many units lie outside the view (D-303), for the report's owner. */
function Summary({ summary }: { readonly summary: ConfirmationSummary }) {
  return (
    <p className="flex flex-wrap gap-x-md text-name font-semibold">
      <span className="flex gap-2xs">
        <span>{t('presence.summaryConfirmed')}</span>
        <span className="tabular-nums">{summary.confirmed}</span>
        <span>{t('presence.summaryOf')}</span>
        <span className="tabular-nums">{summary.total}</span>
      </span>
      {summary.changed === 0 ? null : (
        <span className="text-status-pending-text">
          {t('presence.summaryChanged')} <span className="tabular-nums">{summary.changed}</span>
        </span>
      )}
      {summary.unseen === 0 ? null : (
        <span className="text-text-muted">
          {t('presence.summaryUnseen')} <span className="tabular-nums">{summary.unseen}</span>
        </span>
      )}
    </p>
  )
}

interface Confirm {
  readonly run: (unitId: UnitId, date: CalendarDate, seenSeq: ChangeSeq) => Promise<unknown>
  readonly isPending: boolean
}

/**
 * The rules the day breaks for the report's unit, from the evaluation of the heat row (D-141, D-339). Nothing while it
 * loads, or when nothing breaks.
 */
function Breaches({ date, unitId }: { readonly date: CalendarDate; readonly unitId: UnitId | null }) {
  const violations = useDayViolations(date, unitId)
  if (violations.status === 'failed') return <FailureNotice error={violations.error} />
  if (violations.status !== 'ready' || violations.value.length === 0) return null
  return (
    <div className="flex flex-col gap-xs">
      <p className="text-name font-semibold">{t('rules.dayTitle')}</p>
      <RuleViolations violations={violations.value} />
    </div>
  )
}

function Day({
  day,
  unitId,
  span,
  withReasons,
  confirmations,
  confirm,
}: {
  readonly day: ReportDay
  /** The report's unit, whose rules the day is judged by; NULL for everyone in sight. */
  readonly unitId: UnitId | null
  readonly span: boolean
  readonly withReasons: boolean
  readonly confirmations: DayConfirmations | undefined
  readonly confirm: Confirm
}) {
  const groups = reportGroups(day)
  const level = span ? 4 : 3
  return (
    <section className="flex flex-col gap-lg">
      {span ? <h3 className="text-body font-bold">{formatDate(day.date, 'full')}</h3> : null}
      {day.counts.total === 0 ? <p className="text-body text-text-muted">{t('presence.nobody')}</p> : null}
      {DAY_REPORT_GROUPS.map((group) => (
        <Names key={group} group={group} entries={groups[group]} withReasons={withReasons} level={level} />
      ))}
      <Breaches date={day.date} unitId={unitId} />
      {confirmations === undefined ? null : (
        <div className="flex flex-col gap-xs">
          {confirmations.summary === null ? null : <Summary summary={confirmations.summary} />}
          {day.units.map((section) => {
            const confirmation = confirmations.sections.get(section.key)
            return confirmation === undefined ? null : (
              <UnitLine
                key={section.key}
                section={section}
                level={level}
                date={day.date}
                confirmation={confirmation}
                seenSeq={confirmations.seenSeq}
                confirm={confirm}
              />
            )
          })}
        </div>
      )}
    </section>
  )
}

function Actions({ report, scope, withReasons }: { readonly report: DayReport; readonly scope: string; readonly withReasons: boolean }) {
  const first = report.days[0]?.date
  if (first === undefined) return null
  const words = reportWords(scope)
  return (
    <CopyActions
      text={() => reportText(report, words, withReasons)}
      lines={() => imageLines(report, words, withReasons)}
      firstDay={first}
      title={t('presence.title')}
      copyKey="presence.copy"
      imageKey={null}
    />
  )
}

function SpanControl({ until, setUntil }: { readonly until: CalendarDate | null; readonly setUntil: (next: CalendarDate | null) => void }) {
  const [open, setOpen] = useState(until !== null)
  // The field keeps what is typed, a year half written too; the URL takes only a day after the first one.
  const [draft, setDraft] = useState<CalendarDate | ''>(until ?? '')
  // The URL may change the last day from outside (back, forward, a link): the field follows it.
  const [seen, setSeen] = useState(until)
  if (until !== seen) {
    setSeen(until)
    if (until !== (draft === '' ? null : draft)) setDraft(until ?? '')
    if (until !== null) setOpen(true)
  }
  if (!open && until === null) {
    return (
      <Button
        onPress={() => {
          setOpen(true)
        }}
      >
        {t('presence.span')}
      </Button>
    )
  }
  return (
    <div className="flex flex-wrap items-end gap-sm">
      <DateField
        labelKey="presence.until"
        name="until"
        value={draft}
        onChange={(next) => {
          setDraft(next)
          setUntil(next === '' ? null : next)
        }}
        error={null}
      />
      <Button
        onPress={() => {
          setOpen(false)
          setDraft('')
          setUntil(null)
        }}
      >
        {t('presence.oneDay')}
      </Button>
      <p className="w-full text-micro text-text-muted">
        {t('presence.spanLimit')} <span className="tabular-nums">{DAY_REPORT.maxSpanDays}</span>
      </p>
    </div>
  )
}

function ScopedReport({ scope, onChoose }: { readonly scope: ReportScope; readonly onChoose: (unitId: UnitId | null) => void }) {
  const { day, until, today, days, rotations, canShift, shift, goToToday, setUntil } = usePresenceDay(scope.rotations)
  const filter = useMemo(() => unitFilterOf(scope.unitId) ?? null, [scope.unitId])
  const report = useDayReport(days, filter, rotations)
  const confirmations = useReportConfirmations(days, report, rotations)
  const confirmCommand = useConfirmDayReport()
  // A refusal belongs to the date it was sent for: moving to days without it drops it.
  const [refusal, setRefusal] = useState<{ readonly date: CalendarDate; readonly error: AppError } | null>(null)
  const refused = refusal !== null && days.includes(refusal.date) ? refusal.error : null
  const confirm = useMemo(
    (): Confirm => ({
      isPending: confirmCommand.isPending,
      run: async (unitId, date, seenSeq) => {
        setRefusal(null)
        const result = await confirmCommand.run(unitId, date, seenSeq)
        if (!result.ok) setRefusal({ date, error: result.error })
      },
    }),
    [confirmCommand],
  )
  const withoutReasons = useDeviceFlag(DEVICE_KEYS.dayReportWithoutReasons)
  const withReasons = !withoutReasons.value
  const spans = useFeature(FEATURE_IDS.reportSpan)
  const last = days.at(-1)
  const title = day === null ? '' : until === null || last === undefined || last === day ? formatDate(day, 'full') : formatDateRange(day, last)

  return (
    <div className="flex flex-col gap-md">
      <div className="flex items-center gap-xs">
        <IconButton
          labelKey="presence.previousDay"
          isDisabled={!canShift(-1)}
          onPress={() => {
            shift(-1)
          }}
        >
          <ChevronRight aria-hidden size={16} />
        </IconButton>
        <p aria-live="polite" className="min-w-none flex-1 text-center text-body font-bold tabular-nums">
          {title}
        </p>
        <IconButton
          labelKey="presence.nextDay"
          isDisabled={!canShift(1)}
          onPress={() => {
            shift(1)
          }}
        >
          <ChevronLeft aria-hidden size={16} />
        </IconButton>
      </div>
      {day === null || (day === today && !spans) ? null : (
        <div className="flex flex-wrap items-center gap-sm">
          {day === today ? null : <Button onPress={goToToday}>{t('presence.today')}</Button>}
          {spans ? <SpanControl key={day} until={until} setUntil={setUntil} /> : null}
        </div>
      )}
      <UnitField scope={scope} onChoose={onChoose} />
      {day !== null && days.length === 0 ? <p className="text-body">{t('presence.notReportable')}</p> : null}
      {report.status === 'failed' ? <FailureNotice error={report.error} /> : null}
      {confirmations.status === 'failed' ? <FailureNotice error={confirmations.error} /> : null}
      {refused === null ? null : <FailureNotice error={refused} />}
      {report.status === 'loading' && days.length > 0 ? <LoadingNotice /> : null}
      {report.status === 'ready' ? (
        <>
          <Actions report={report.value} scope={scopeName(scope)} withReasons={withReasons} />
          {report.value.hasReasons ? (
            <SwitchField
              labelKey="presence.reasons"
              name="reasons"
              value={withReasons}
              onChange={(next) => {
                withoutReasons.set(!next)
              }}
            />
          ) : null}
          {report.value.days.map((row) => (
            <Day
              key={row.date}
              day={row}
              unitId={scope.unitId}
              span={report.value.days.length > 1}
              withReasons={withReasons}
              confirmations={confirmations.status === 'ready' ? confirmations.value.get(row.date) : undefined}
              confirm={confirm}
            />
          ))}
        </>
      ) : null}
    </div>
  )
}

function DayReportBody() {
  const { scope, choose } = useReportScope()
  if (scope.status === 'failed') return <FailureNotice error={scope.error} />
  if (scope.status === 'loading') return <LoadingNotice />
  return <ScopedReport scope={scope.value} onChoose={choose} />
}

/**
 * The report's drawer (D-454), while the URL names the report and the actor may open the soldiers module (D-134). It
 * opens at its full stop: a report is read at length.
 */
export function DayReportDialog() {
  const panel = usePanel()
  const access = useModuleAccess()
  if (panel.panel !== PANEL_IDS.presence || !access.soldiers) return null
  return (
    <StopDrawer title={t('presence.title')} opensAt="full" onClose={panel.close}>
      <DayReportBody />
    </StopDrawer>
  )
}
