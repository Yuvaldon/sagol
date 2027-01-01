import type { CalendarDate } from '@contracts'
import type { I18nKey } from '@i18n'

// What a day of the soldier's strip and month is (D-454), and the words read aloud for it. The leave round, the
// soldier's regular turn at home, is told apart from another absence (D-268).

export type DayState = 'base' | 'round' | 'away' | 'pending'

export interface StripDay {
  readonly date: CalendarDate
  readonly state: DayState
  /** The leave that makes the day what it is: a run of days of one leave is drawn as one segment (OI-395). */
  readonly leave_id?: string | null
  /** The name written across a request that waits: its type's (OI-395). */
  readonly label?: string | null
}

export const DAY_STATE_KEYS: Readonly<Record<DayState, I18nKey>> = {
  base: 'kit.dayBase',
  round: 'kit.dayRound',
  away: 'kit.dayAway',
  pending: 'kit.dayPending',
}

/**
 * How a day is drawn, one map for the strip and the month, and the language of the boards (D-511, D-524): a day on base is
 * full, a day at home by the round is empty, another absence is green, as what was approved is, and a request that waits has a yellow edge (D-537).
 */
export const DAY_LOOKS: Readonly<Record<DayState, string>> = {
  base: 'bg-board-present',
  round: '',
  away: 'bg-board-approved',
  pending: 'asked-edge',
}

type Drawn = Pick<StripDay, 'state' | 'leave_id'>

/**
 * How many days, from each day, the run that starts there is drawn across; 0 for a day inside a run. Days alike are one run,
 * as a bar of the gantt is, a run of one leave ends with it, and a row of `perRow` days ends every run.
 */
export function runLengths(days: readonly (Partial<Drawn> | null)[], perRow = days.length): number[] {
  const goesOn = (index: number) => {
    const [before, day] = [days[index - 1], days[index]]
    if (index % perRow === 0 || before === null || before === undefined || day === null || day === undefined || day.state === undefined) return false
    return before.state === day.state && (before.leave_id ?? null) === (day.leave_id ?? null)
  }
  return days.map((_, index) => {
    if (goesOn(index)) return 0
    let length = 1
    while (index + length < days.length && goesOn(index + length)) length += 1
    return length
  })
}

/** The width of a run's ground, from its first day: each day a column, the gap between them included. */
export function runWidth(length: number, gap = '0px'): string {
  return `calc(${String(length)} * 100% + ${String(length - 1)} * ${gap})`
}

/** A day of a month: with what the soldier's day is, or with no state where the month only picks days. */
export interface MonthDay {
  readonly date: CalendarDate
  readonly state?: DayState
}
