import {
  SheetRowStatus,
  type CalendarDate,
  type LeaveId,
  type SheetDifference,
  type SheetRow,
  type SheetRowFacts,
  type SheetStep,
  type SoldierId,
} from '@contracts'
import { compareDates, type DateRange, type DateSpan } from '../time'

// What a run does to the sheet (D-600). The approved leaves are the truth, and the sheet is made to say the same: the plan is
// worked out from both each time, so a run that was lost, repeated or cut in the middle needs nothing but the next one.
//
// A row is the app's once it carries a leave's id. What the app last wrote in it tells who changed it since: a row that still
// says that is the app's to change, and one that says anything else was changed by a person, who is asked and never overruled.

/** One leave of a soldier, as the sheet is concerned: whether it takes them away now. */
export interface SheetLeave extends DateRange {
  readonly id: LeaveId
  readonly is_away: boolean
}

/** A soldier who was matched to a name of the sheet. */
export interface SheetSoldier {
  readonly soldier_id: SoldierId
  readonly sheet_name: string
  readonly is_marked: boolean
  readonly is_overruled: boolean
  /** Every leave of theirs, whatever its state: one that no longer counts may have a row to take back. */
  readonly leaves: readonly SheetLeave[]
  /** The days they serve: on any other the app has nothing to say of them. */
  readonly serves: readonly DateSpan[]
}

/** A used row of the sheet's list of requests. */
export interface SheetTabRow {
  readonly row: number
  /** What stands in the app's own column; NULL when empty. */
  readonly leave_id: string | null
  readonly facts: SheetRowFacts
}

/** A person in the sheet's list of people. */
export interface SheetTabPerson {
  readonly row: number
  readonly name: string
  /** They are set as there on every day no row says otherwise. */
  readonly is_marked: boolean
}

/** The sheet as it was read. */
export interface SheetState {
  readonly rows: readonly SheetTabRow[]
  readonly people: readonly SheetTabPerson[]
  /** The rows that hold nothing, in the order they are to be used. */
  readonly free: readonly number[]
  /** The first and the last day of its board. */
  readonly days: DateRange
}

/** One row to write. `add` fills an empty row; `adopt` writes the id alone; `reject` is a row of the person's that is not the app's. */
export type SheetWrite =
  | { readonly kind: 'add' | 'adopt' | 'adopt_days' | 'change' | 'cancel'; readonly row: number; readonly leave_id: LeaveId; readonly facts: SheetRowFacts }
  | { readonly kind: 'reject'; readonly row: number }

/** A person to set as there on every day. */
export interface SheetFixed {
  readonly row: number
  readonly soldier_id: SoldierId
}

/** What was written for a leave, without who and when. */
export type SheetWritten = Pick<SheetRow, 'leave_id' | 'sheet_name' | 'start_date' | 'end_date' | 'status' | 'sending'>

export interface SheetPlan {
  readonly writes: readonly SheetWrite[]
  readonly marks: readonly SheetFixed[]
  /** The same, as the dry run tells it. */
  readonly steps: readonly SheetStep[]
  /** What a person changed, left as it is. */
  readonly differences: readonly SheetDifference[]
  /** Everything to remember once the plan is carried out, in place of what was remembered. */
  readonly written: readonly SheetWritten[]
  /** Who was set as there on every day, or will be once it is carried out. */
  readonly marked: readonly SoldierId[]
  /** There was no empty row for everything. */
  readonly is_full: boolean
}

const { approved, rejected } = SheetRowStatus.enum

function sameFacts(a: SheetRowFacts, b: SheetRowFacts): boolean {
  return a.name === b.name && a.start_date === b.start_date && a.end_date === b.end_date && a.status === b.status
}

function factsOf(written: SheetWritten): SheetRowFacts {
  return { name: written.sheet_name, start_date: written.start_date, end_date: written.end_date, status: written.status }
}

/** The row says what the app last wrote in it, or what it was writing when it was cut. */
function isAsWritten(facts: SheetRowFacts, last: SheetWritten): boolean {
  return sameFacts(facts, factsOf(last)) || (last.sending !== null && sameFacts(facts, last.sending))
}

function touches(range: DateRange, other: DateRange): boolean {
  return compareDates(range.start_date, other.end_date) <= 0 && compareDates(other.start_date, range.end_date) <= 0
}

/** The row's days lie inside the range; a row with no end is of one day. */
function liesIn(facts: SheetRowFacts, range: DateRange): boolean {
  const start = facts.start_date
  return start !== null && compareDates(range.start_date, start) <= 0 && compareDates(facts.end_date ?? start, range.end_date) <= 0
}

const isOf = (facts: SheetRowFacts, range: DateRange): boolean => facts.start_date === range.start_date && (facts.end_date ?? facts.start_date) === range.end_date

const byDays = (a: DateRange, b: DateRange): number => compareDates(a.start_date, b.start_date) || compareDates(a.end_date, b.end_date)

/** What a run does to make the sheet say what the app says, given what was last written for each leave. */
export function planSheet(soldiers: readonly SheetSoldier[], state: SheetState, remembered: Iterable<SheetWritten>): SheetPlan {
  const memory = new Map([...remembered].map((row) => [row.leave_id, row]))
  const people = new Map(state.people.map((person) => [person.name, person]))
  const rowsById = new Map<string, SheetTabRow[]>()
  for (const row of state.rows) {
    if (row.leave_id !== null) rowsById.set(row.leave_id, [...(rowsById.get(row.leave_id) ?? []), row])
  }
  const writes: SheetWrite[] = []
  const marks: SheetFixed[] = []
  const steps: SheetStep[] = []
  const differences: SheetDifference[] = []
  const written = new Map(memory)
  const marked: SoldierId[] = []
  /** Rows that already have a leave, or a write. */
  const used = new Set<number>()
  const waiting: { soldier: SheetSoldier; leave: SheetLeave }[] = []

  function remember(leave_id: LeaveId, facts: SheetRowFacts): void {
    if (facts.start_date === null) return
    written.set(leave_id, { leave_id, sheet_name: facts.name, start_date: facts.start_date, end_date: facts.end_date ?? facts.start_date, status: facts.status, sending: null })
  }

  const here = soldiers.filter((soldier) => {
    if (people.has(soldier.sheet_name)) return true
    differences.push({ kind: 'name_gone', soldier_id: soldier.soldier_id })
    return false
  })

  // The rows that are the app's already.
  for (const soldier of here) {
    const { soldier_id, sheet_name, is_overruled } = soldier
    for (const leave of soldier.leaves.toSorted(byDays)) {
      const last = memory.get(leave.id)
      // An id that stands beside another person's name was carried there by a sort or a copy: that row is theirs.
      const own = (rowsById.get(leave.id) ?? []).filter(({ facts }) => facts.name === sheet_name || facts.name === last?.sheet_name)
      const row = own.find(({ facts }) => last !== undefined && isAsWritten(facts, last)) ?? own[0]
      if (row === undefined) {
        // A leave that lies wholly outside the board has nothing to say there.
        if (!leave.is_away || !touches(leave, state.days)) {
          written.delete(leave.id)
        } else if (last?.status === approved && !is_overruled) {
          differences.push({ kind: 'row', soldier_id, leave_id: leave.id, start_date: leave.start_date, end_date: leave.end_date, found: null })
        } else waiting.push({ soldier, leave })
        continue
      }
      used.add(row.row)
      const { facts } = row
      const target: SheetRowFacts = leave.is_away
        ? { name: sheet_name, start_date: leave.start_date, end_date: leave.end_date, status: approved }
        : { ...facts, status: rejected }
      if (sameFacts(facts, target)) {
        remember(leave.id, target)
      } else if (last === undefined || is_overruled || isAsWritten(facts, last)) {
        const kind = leave.is_away ? 'change' : 'cancel'
        writes.push({ kind, row: row.row, leave_id: leave.id, facts: target })
        const days = { start_date: leave.start_date, end_date: leave.end_date }
        steps.push(leave.is_away ? { kind: 'change', soldier_id, ...days, from: { start_date: facts.start_date, end_date: facts.end_date } } : { kind: 'cancel', soldier_id, ...days })
        remember(leave.id, target)
      } else {
        differences.push({ kind: 'row', soldier_id, leave_id: leave.id, start_date: leave.start_date, end_date: leave.end_date, found: facts })
      }
    }
  }

  // A row someone wrote by hand for the same person is taken over and not written twice. One that waits or was refused never is.
  const others = (name: string) => state.rows.filter(({ row, facts }) => !used.has(row) && facts.name === name && facts.status === approved)
  function adopt(fits: (facts: SheetRowFacts, leave: SheetLeave) => boolean): void {
    for (const item of [...waiting]) {
      const { soldier, leave } = item
      const row = others(soldier.sheet_name).find(({ leave_id, facts }) => leave_id === null && fits(facts, leave))
      if (row === undefined) continue
      waiting.splice(waiting.indexOf(item), 1)
      used.add(row.row)
      const facts: SheetRowFacts = { name: soldier.sheet_name, start_date: leave.start_date, end_date: leave.end_date, status: approved }
      const step = { soldier_id: soldier.soldier_id, start_date: leave.start_date, end_date: leave.end_date }
      if (isOf(row.facts, leave)) {
        writes.push({ kind: 'adopt', row: row.row, leave_id: leave.id, facts: row.facts })
        steps.push({ kind: 'adopt', ...step })
        remember(leave.id, row.facts)
      } else {
        writes.push({ kind: 'adopt_days', row: row.row, leave_id: leave.id, facts })
        steps.push({ kind: 'adopt_days', ...step, from: { start_date: row.facts.start_date, end_date: row.facts.end_date } })
        remember(leave.id, facts)
      }
    }
  }
  adopt(isOf)
  adopt(liesIn)

  const free = state.free.values()
  let is_full = false
  for (const { soldier, leave } of waiting) {
    const next = free.next()
    if (next.done === true) {
      is_full = true
      break
    }
    const facts: SheetRowFacts = { name: soldier.sheet_name, start_date: leave.start_date, end_date: leave.end_date, status: approved }
    writes.push({ kind: 'add', row: next.value, leave_id: leave.id, facts })
    steps.push({ kind: 'add', soldier_id: soldier.soldier_id, start_date: leave.start_date, end_date: leave.end_date })
    remember(leave.id, facts)
  }

  for (const soldier of here) {
    const { soldier_id, sheet_name, is_overruled } = soldier
    const person = people.get(sheet_name)
    if (person === undefined) continue
    if (is_overruled) {
      const away = soldier.leaves.filter((leave) => leave.is_away)
      for (const { row, facts } of others(sheet_name)) {
        if (away.some((leave) => liesIn(facts, leave))) continue
        writes.push({ kind: 'reject', row })
        if (facts.start_date !== null) steps.push({ kind: 'cancel', soldier_id, start_date: facts.start_date, end_date: facts.end_date ?? facts.start_date })
      }
    }
    if (!person.is_marked && soldier.is_marked && !is_overruled) differences.push({ kind: 'unmarked', soldier_id })
    else if (!person.is_marked) {
      marks.push({ row: person.row, soldier_id })
      steps.push({ kind: 'mark', soldier_id })
    }
    marked.push(soldier_id)
  }
  return { writes, marks, steps, differences, written: [...written.values()], marked, is_full }
}

/** Whether the app says the soldier is away on the day. */
export function isAwayOn(soldier: Pick<SheetSoldier, 'leaves'>, day: CalendarDate): boolean {
  return soldier.leaves.some((leave) => leave.is_away && compareDates(leave.start_date, day) <= 0 && compareDates(day, leave.end_date) <= 0)
}
