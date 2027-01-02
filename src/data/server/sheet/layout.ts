import { COMPANY_SHEET } from '@config'
import { SheetRowStatus, type CalendarDate, type SheetRowFacts } from '@contracts'
import { addDays, daysBetween, type BoardDay, type SheetBoard, type SheetPlan, type SheetState, type SheetTabPerson, type SheetTabRow } from '@domain'
import { SheetServiceError, type CellValue, type SheetRequest, type SheetService, type SheetTab } from './google'

// The company's sheet, as its cells hold it (D-600): found by its headers, read into what the domain speaks of, and a plan of
// the domain's written back as changes of cells. Nothing but the cells named here is ever written.

const { requests: REQUESTS, board: BOARD } = COMPANY_SHEET

/** The day a date's number counts from. */
const DAY_ZERO: CalendarDate = '1899-12-30'

const dateOf = (value: CellValue): CalendarDate | null => (typeof value === 'number' && value > 0 ? addDays(DAY_ZERO, Math.floor(value)) : null)
const numberOf = (date: CalendarDate): number => daysBetween(DAY_ZERO, date)
const textOf = (value: CellValue): string => (value === null || typeof value === 'object' ? '' : String(value).trim())

type RequestColumn = keyof typeof REQUESTS.headers

/** Where everything stands, from 0. */
export interface SheetPlaces {
  readonly requestsTab: number
  readonly columns: Readonly<Record<RequestColumn, number>>
  /** The app's own column, and whether it has to be added first. */
  readonly id: number
  readonly addsId: boolean
  readonly boardTab: number
  readonly fixedDays: number
}

export interface SheetReading {
  readonly state: SheetState
  readonly board: SheetBoard
  readonly places: SheetPlaces
}

const layout = (detail: string) => new SheetServiceError('layout', detail)

/** The one column under the header. Two of one name leave it unknown which is meant. */
function columnOf(headers: readonly CellValue[], header: string): number {
  const at = headers.flatMap((value, index) => (textOf(value) === header ? [index] : []))
  const [only] = at
  if (only === undefined || at.length > 1) throw layout('a header')
  return only
}

function statusOf(value: CellValue): SheetRowStatus {
  const text = textOf(value)
  if (text === REQUESTS.statuses.approved) return SheetRowStatus.enum.approved
  return text === REQUESTS.statuses.rejected ? SheetRowStatus.enum.rejected : SheetRowStatus.enum.other
}

function readRequests(tab: SheetTab) {
  const headers = tab.rows[REQUESTS.headerRow - 1] ?? []
  const columns: Record<RequestColumn, number> = {
    name: columnOf(headers, REQUESTS.headers.name),
    start: columnOf(headers, REQUESTS.headers.start),
    end: columnOf(headers, REQUESTS.headers.end),
    type: columnOf(headers, REQUESTS.headers.type),
    reason: columnOf(headers, REQUESTS.headers.reason),
    status: columnOf(headers, REQUESTS.headers.status),
  }
  const addsId = !headers.some((value) => textOf(value) === REQUESTS.idHeader)
  const id = addsId ? tab.columnCount : columnOf(headers, REQUESTS.idHeader)
  const own = [...Object.values(columns), id]
  const rows: SheetTabRow[] = []
  const empty: number[] = []
  for (let index = REQUESTS.headerRow; index < tab.rowCount; index += 1) {
    const cells = tab.rows[index] ?? []
    const at = (column: number): CellValue => cells[column] ?? null
    const name = textOf(at(columns.name))
    const leave_id = textOf(at(id))
    if (name !== '' || leave_id !== '') {
      const facts: SheetRowFacts = { name, start_date: dateOf(at(columns.start)), end_date: dateOf(at(columns.end)), status: statusOf(at(columns.status)) }
      rows.push({ row: index, leave_id: leave_id === '' ? null : leave_id, facts })
    } else if (own.every((column) => textOf(at(column)) === '')) empty.push(index)
  }
  // After everything that is there first, so that the rows stay in the order they were given in.
  const last = rows.at(-1)?.row ?? 0
  const free = [...empty.filter((row) => row > last), ...empty.filter((row) => row < last)]
  return { rows, free, columns, id, addsId }
}

/** What the board says in one cell. A word nobody told of is never guessed at. */
function dayOf(value: CellValue): BoardDay {
  if (value !== null && typeof value === 'object') return 'unknown'
  const text = textOf(value)
  if (text === '' || text === BOARD.notCalledUp) return 'none'
  if (text.startsWith(BOARD.days.present)) return 'present'
  return text.startsWith(BOARD.days.home) || text.startsWith(BOARD.days.leave) ? 'away' : 'unknown'
}

function readBoard(tab: SheetTab) {
  const headers = tab.rows[BOARD.headerRow - 1] ?? []
  const name = columnOf(headers, BOARD.headers.name)
  const fixedDays = columnOf(headers, BOARD.headers.fixedDays)
  const dates = headers.flatMap((value, column) => {
    const date = dateOf(value)
    return date === null ? [] : [{ column, date }]
  })
  const first = dates[0]
  const last = dates.at(-1)
  if (first === undefined || last === undefined) throw layout('no dates on the board')
  if (dates.some(({ date }, index) => date !== addDays(first.date, index))) throw layout('the dates of the board')
  const people: SheetTabPerson[] = []
  const days = new Map<string, readonly BoardDay[]>()
  for (const [row, cells] of tab.rows.entries()) {
    const person = row < BOARD.headerRow ? '' : textOf(cells[name] ?? null)
    // The sheet's own formulas find a name by its first row.
    if (person === '' || days.has(person)) continue
    people.push({ row, name: person, is_marked: textOf(cells[fixedDays] ?? null) === BOARD.everyDay })
    days.set(person, dates.map(({ column }) => dayOf(cells[column] ?? null)))
  }
  return { fixedDays, people, board: { dates: dates.map(({ date }) => date), people: days }, days: { start_date: first.date, end_date: last.date } }
}

/** The sheet as it stands now. */
export async function readSheet(service: SheetService): Promise<SheetReading> {
  const tabs = await service.read([REQUESTS.tab, BOARD.tab])
  const requestsTab = tabs.get(REQUESTS.tab)
  const boardTab = tabs.get(BOARD.tab)
  if (requestsTab === undefined || boardTab === undefined) throw layout('a tab is gone')
  const { rows, free, columns, id, addsId } = readRequests(requestsTab)
  const { people, board, days, fixedDays } = readBoard(boardTab)
  return { state: { rows, people, free, days }, board, places: { requestsTab: requestsTab.id, columns, id, addsId, boardTab: boardTab.id, fixedDays } }
}

interface SheetCell {
  readonly tab: number
  readonly row: number
  readonly column: number
  readonly value: string | number
}

/** Cells that touch each other as one change: side by side in a row, and then the same columns of the rows after it. */
function gathered(cells: readonly SheetCell[]): SheetRequest[] {
  const blocks: { tab: number; row: number; column: number; rows: SheetCell['value'][][] }[] = []
  const strips: { tab: number; row: number; column: number; values: SheetCell['value'][] }[] = []
  for (const { tab, row, column, value } of cells.toSorted((a, b) => a.tab - b.tab || a.row - b.row || a.column - b.column)) {
    const last = strips.at(-1)
    if (last !== undefined && last.tab === tab && last.row === row && last.column + last.values.length === column) last.values.push(value)
    else strips.push({ tab, row, column, values: [value] })
  }
  for (const { tab, row, column, values } of strips) {
    const above = blocks.find((block) => block.tab === tab && block.column === column && block.row + block.rows.length === row && block.rows[0]?.length === values.length)
    if (above === undefined) blocks.push({ tab, row, column, rows: [values] })
    else above.rows.push(values)
  }
  return blocks.map(({ tab, row, column, rows }) => ({
    updateCells: {
      start: { sheetId: tab, rowIndex: row, columnIndex: column },
      rows: rows.map((values) => ({ values: values.map((value) => ({ userEnteredValue: typeof value === 'number' ? { numberValue: value } : { stringValue: value } })) })),
      fields: 'userEnteredValue',
    },
  }))
}

/** The changes of cells that carry a plan out, as one request: the cells of a row that are not the app's are not in it. */
export function requestsOf({ writes, marks }: Pick<SheetPlan, 'writes' | 'marks'>, places: SheetPlaces): SheetRequest[] {
  const { columns, id, requestsTab } = places
  const cells: SheetCell[] = marks.map(({ row }) => ({ tab: places.boardTab, row, column: places.fixedDays, value: BOARD.everyDay }))
  const put = (row: number, column: number, value: string | number) => cells.push({ tab: requestsTab, row, column, value })
  const putDays = (row: number, { start_date, end_date }: SheetRowFacts) => {
    if (start_date !== null) put(row, columns.start, numberOf(start_date))
    if (end_date !== null) put(row, columns.end, numberOf(end_date))
  }
  for (const write of writes) {
    const { row } = write
    switch (write.kind) {
      case 'adopt':
        put(row, id, write.leave_id)
        break
      case 'adopt_days':
        putDays(row, write.facts)
        put(row, id, write.leave_id)
        break
      case 'change':
        put(row, columns.name, write.facts.name)
        putDays(row, write.facts)
        put(row, columns.status, REQUESTS.statuses.approved)
        break
      case 'cancel':
      case 'reject':
        put(row, columns.status, REQUESTS.statuses.rejected)
        break
      case 'add':
        put(row, columns.name, write.facts.name)
        putDays(row, write.facts)
        put(row, columns.type, REQUESTS.type)
        put(row, columns.reason, REQUESTS.reason)
        put(row, columns.status, REQUESTS.statuses.approved)
        put(row, id, write.leave_id)
        break
    }
  }
  const adds = places.addsId && cells.some((cell) => cell.tab === requestsTab && cell.column === id)
  if (adds) put(REQUESTS.headerRow - 1, id, REQUESTS.idHeader)
  return [...(adds ? [{ appendDimension: { sheetId: requestsTab, dimension: 'COLUMNS', length: 1 } } as const] : []), ...gathered(cells)]
}
