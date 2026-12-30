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
 * full, a day at home by the round is empty, another absence is pale, and a request that waits has a dashed edge.
 */
export const DAY_LOOKS: Readonly<Record<DayState, string>> = {
  base: 'bg-board-present',
  round: '',
  away: 'bg-board-away',
  pending: 'asked-edge',
}

/** A day of a month: with what the soldier's day is, or with no state where the month only picks days. */
export interface MonthDay {
  readonly date: CalendarDate
  readonly state?: DayState
}
