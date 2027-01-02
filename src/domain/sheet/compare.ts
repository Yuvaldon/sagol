import type { CalendarDate, LeaveId, SheetDifference, SheetRowFacts } from '@contracts'
import { addDays, spanCovers } from '../time'
import { isAwayOn, type SheetSoldier, type SheetState } from './plan'

// Whether the sheet says what the app says (D-600). Its board is read, not what was written to it: the board is what people look
// at, and a row that was written well may still be hidden by another.

/** What the board says of a person on a day. `none`: nothing, as for who was not called up; `unknown`: nothing the app can read. */
export type BoardDay = 'present' | 'away' | 'none' | 'unknown'

export interface SheetBoard {
  readonly dates: readonly CalendarDate[]
  /** By the name in the sheet, a word for each of `dates`. */
  readonly people: ReadonlyMap<string, readonly BoardDay[]>
}

/** The days on which the board and the app differ, run by run, for who is in the board. */
export function boardDifferences(soldiers: readonly SheetSoldier[], board: SheetBoard): SheetDifference[] {
  return soldiers.flatMap((soldier): SheetDifference[] => {
    const days = board.people.get(soldier.sheet_name)
    if (days === undefined) return []
    const { soldier_id } = soldier
    const runs: Extract<SheetDifference, { kind: 'days' }>[] = []
    for (const [index, date] of board.dates.entries()) {
      if (!soldier.serves.some((span) => spanCovers(span, date))) continue
      const said = days[index] ?? 'none'
      if (said === 'none') return [{ kind: 'not_called_up', soldier_id }]
      const away = isAwayOn(soldier, date)
      if (said !== 'unknown' && away === (said === 'away')) continue
      const last = runs.at(-1)
      if (last !== undefined && last.away === away && addDays(last.end_date, 1) === date) last.end_date = date
      else runs.push({ kind: 'days', soldier_id, start_date: date, end_date: date, away })
    }
    return runs
  })
}

const keyOf = (facts: SheetRowFacts): string => JSON.stringify([facts.name, facts.start_date, facts.end_date, facts.status])

/**
 * Other people's rows that stood right before a write and are gone right after it. A row that moved is found by what it says. One
 * that somebody changed at the same moment is not lost: there are as many rows as there were.
 */
export function lostRows(before: SheetState, after: SheetState, ours: ReadonlySet<LeaveId | string>, touched: ReadonlySet<number>): SheetRowFacts[] {
  const others = (state: SheetState, skip: ReadonlySet<number>) => state.rows.filter(({ row, leave_id }) => (leave_id === null || !ours.has(leave_id)) && !skip.has(row)).map(({ facts }) => facts)
  const stood = others(before, touched)
  const stand = others(after, touched)
  if (stand.length >= stood.length) return []
  const counts = new Map<string, number>()
  for (const facts of stand) counts.set(keyOf(facts), (counts.get(keyOf(facts)) ?? 0) + 1)
  return stood.filter((facts) => {
    const left = counts.get(keyOf(facts)) ?? 0
    if (left > 0) counts.set(keyOf(facts), left - 1)
    return left === 0
  })
}
