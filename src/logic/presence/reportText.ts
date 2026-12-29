import { DAY_REPORT, DAY_REPORT_GROUPS, type DayReportGroup } from '@config'
import type { CalendarDate } from '@contracts'
import { reportGroups, type DayReport, type ReportEntry } from './report'

// The day report as lines (D-195, D-504): per day its title, its date, and the names of each group that holds anyone. The
// text copy and the image are made of the same lines, so the two never say different things. The order of the groups
// lives in config and the words come from the caller's i18n. Pure.

/** The words of the report, in the viewer's language. */
export interface ReportWords {
  /** The report's name and the unit it is of. */
  readonly title: string
  readonly date: (date: CalendarDate) => string
  /** A group's name and how many it holds. */
  readonly group: (group: DayReportGroup, size: number) => string
  /** One soldier's line: the name and, for who left on the day, why, while the reasons show. */
  readonly entry: (entry: ReportEntry, withReasons: boolean) => string
}

export interface ReportLine {
  readonly kind: 'title' | 'date' | 'group' | 'entry'
  readonly text: string
}

const { lineStart, bold } = DAY_REPORT.text

/** The report's lines, day by day. */
export function reportLines(report: DayReport, words: ReportWords, withReasons: boolean): readonly (readonly ReportLine[])[] {
  return report.days.map((day): readonly ReportLine[] => {
    const groups = reportGroups(day)
    return [
      { kind: 'title', text: words.title },
      { kind: 'date', text: words.date(day.date) },
      ...DAY_REPORT_GROUPS.flatMap((group): ReportLine[] =>
        groups[group].length === 0
          ? []
          : [
              { kind: 'group', text: words.group(group, groups[group].length) },
              ...groups[group].map((entry): ReportLine => ({ kind: 'entry', text: words.entry(entry, withReasons) })),
            ],
      ),
    ]
  })
}

const textOf = (line: ReportLine) => (line.kind === 'entry' ? line.text : `${bold}${line.text}${bold}`)

/** The report as text for a messaging app: the headings bold, an empty line above each group, every line marked right to left. */
export function reportText(report: DayReport, words: ReportWords, withReasons: boolean): string {
  return reportLines(report, words, withReasons)
    .map((lines) => lines.flatMap((line) => [...(line.kind === 'group' ? [''] : []), textOf(line)]).join(`\n${lineStart}`))
    .map((day) => `${lineStart}${day}`)
    .join(`\n${lineStart}\n${lineStart}\n`)
}
