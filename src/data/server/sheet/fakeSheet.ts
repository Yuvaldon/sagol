import { COMPANY_SHEET } from '@config'
import type { CalendarDate } from '@contracts'
import { addDays, daysBetween } from '@domain'
import type { CellValue, SheetRequest } from './google'

// The company's sheet for the tests alone: the service's answers over HTTP, and a board worked out as the sheet's own formulas
// do it. Whoever is called up is there on the days of their turn, or on every day once they have all seven; the first row of
// theirs that is not refused and holds the day says otherwise: away when it was approved, and with a question mark while it waits.

const { requests: REQUESTS, board: BOARD } = COMPANY_SHEET
const REQUEST_HEADERS = ['מזהה', 'תאריך הגשה', 'שם', 'מחלקה', 'מתאריך', 'עד תאריך', 'סוג', 'פירוט הבקשה', 'סטטוס', 'מאשר', 'הערות']
const [NAME, START, END, TYPE, REASON, STATUS] = [2, 4, 5, 6, 7, 8]
const BOARD_HEADERS = ['שם', 'מחלקה', 'תפקיד / הערה', 'בצו?', 'סוג', 'הסבב שבחר החייל', 'חצי', 'כניסה ראשונה לבסיס', 'פיזור ימים', 'היסט כולל', 'ימים קבועים בשבוע', 'ימי בסיס', 'אורך מחזור']
const FIXED = 10
const FIRST_DAY_COLUMN = 13
const DAY_ZERO = '1899-12-30'
const serial = (date: CalendarDate) => daysBetween(DAY_ZERO, date)

export interface FakePerson {
  readonly name: string
  readonly calledUp?: boolean
  /** The days they are there by their turn; every day unless given. */
  readonly base?: (day: number) => boolean
}

export interface FakeRow {
  readonly name: string
  readonly start: CalendarDate
  readonly end: CalendarDate | null
  readonly status?: string
  readonly reason?: string
}

export interface FakeSheetOptions {
  readonly people: readonly FakePerson[]
  readonly firstDay: CalendarDate
  readonly dayCount: number
  readonly rowCount?: number
}

export class FakeSheet {
  requests: CellValue[][]
  people: (FakePerson & { fixed: string })[]
  /** The names of the columns of the list of requests, as someone may change them. */
  columnCount: number
  readonly written: SheetRequest[][] = []
  reads = 0
  /** Runs in the middle of things: what someone else does to the sheet right before the app reads or writes. */
  before: (what: 'read' | 'write') => void | Promise<void> = () => undefined
  /** The status the next answers have, by what was asked, until it is taken off; `cut`: it was done and the answer never came. */
  failing: { read?: number; write?: number | 'cut'; token?: number } = {}
  readonly #options: FakeSheetOptions
  readonly tokens: URLSearchParams[] = []

  constructor(options: FakeSheetOptions) {
    this.#options = options
    this.columnCount = REQUEST_HEADERS.length
    this.requests = [REQUEST_HEADERS.slice(), ...Array.from({ length: (options.rowCount ?? 40) - 1 }, (): CellValue[] => [])]
    this.people = options.people.map((person) => ({ ...person, fixed: '' }))
  }

  /** A row written by hand, in the first that is empty. */
  add({ name, start, end, status = REQUESTS.statuses.approved, reason = 'חתונה' }: FakeRow): number {
    const row = this.requests.findIndex((cells, index) => index > 0 && cells[NAME] === undefined)
    const cells: CellValue[] = []
    cells[NAME] = name
    cells[START] = serial(start)
    cells[END] = end === null ? null : serial(end)
    cells[TYPE] = REQUESTS.type
    cells[REASON] = reason
    cells[STATUS] = status
    this.requests[row] = Array.from(cells, (value) => value ?? null)
    return row
  }

  get idColumn(): number {
    return this.requests[0]?.indexOf(REQUESTS.idHeader) ?? -1
  }

  /** The rows in words, in their order. */
  rows(): { row: number; name: string; start: CalendarDate | null; end: CalendarDate | null; reason: string; status: string; id: string }[] {
    const day = (value: CellValue | undefined) => (typeof value === 'number' ? addDays(DAY_ZERO, value) : null)
    return this.requests.flatMap((cells, row) =>
      row === 0 || typeof cells[NAME] !== 'string' || cells[NAME] === ''
        ? []
        : [{ row, name: cells[NAME], start: day(cells[START]), end: day(cells[END]), reason: String(cells[REASON] ?? ''), status: String(cells[STATUS] ?? ''), id: String(cells[this.idColumn] ?? '') }],
    )
  }

  /** What the board says of a person, a letter a day. */
  board(name: string): string {
    const person = this.people.find((one) => one.name === name)
    return person === undefined ? '' : this.#daysOf(person).join('')
  }

  #daysOf(person: FakePerson & { fixed: string }): string[] {
    const first = serial(this.#options.firstDay)
    const own = this.requests.flatMap((cells, row) => {
      const [start, end] = [cells[START], cells[END]]
      if (row === 0 || cells[NAME] !== person.name || typeof start !== 'number' || cells[STATUS] === REQUESTS.statuses.rejected) return []
      return [{ start, end: typeof end === 'number' ? end : start, isApproved: cells[STATUS] === REQUESTS.statuses.approved }]
    })
    return Array.from({ length: this.#options.dayCount }, (_, index) => {
      if (person.calledUp === false) return BOARD.notCalledUp
      const base = person.fixed === BOARD.everyDay || (person.base?.(index) ?? true) ? BOARD.days.present : BOARD.days.home
      const row = own.find(({ start, end }) => start <= first + index && first + index <= end)
      if (row === undefined) return base
      return row.isApproved ? BOARD.days.leave : `${base}?`
    })
  }

  #answer(): unknown {
    const cells = (values: readonly CellValue[]) => ({
      values: Array.from(values, (value) => {
        if (value === null || value === undefined || value === '') return {}
        if (typeof value === 'object') return { effectiveValue: { errorValue: { type: 'REF' } } }
        return { effectiveValue: typeof value === 'string' ? { stringValue: value } : typeof value === 'number' ? { numberValue: value } : { boolValue: value } }
      }),
    })
    const dates = Array.from({ length: this.#options.dayCount }, (_, index) => serial(addDays(this.#options.firstDay, index)))
    const people = this.people.map((person) => {
      const row: CellValue[] = Array.from({ length: FIRST_DAY_COLUMN }, () => null)
      row[0] = person.name
      row[3] = person.calledUp !== false
      row[FIXED] = person.fixed
      return [...row, ...this.#daysOf(person)]
    })
    return {
      sheets: [
        {
          properties: { sheetId: 5, title: REQUESTS.tab, gridProperties: { rowCount: this.requests.length, columnCount: this.columnCount } },
          data: [{ rowData: this.requests.map(cells) }],
        },
        {
          properties: { sheetId: 1, title: BOARD.tab, gridProperties: { rowCount: 60, columnCount: FIRST_DAY_COLUMN + dates.length } },
          data: [{ rowData: [['גרף יציאות'], [], [], [...BOARD_HEADERS, ...dates], ...people].map(cells) }],
        },
      ],
    }
  }

  #write(requests: readonly SheetRequest[]): void {
    const requestsNow = this.requests.map((row) => row.slice())
    const peopleNow = this.people.map((person) => ({ ...person }))
    let columns = this.columnCount
    for (const request of requests) {
      if ('appendDimension' in request) {
        columns += request.appendDimension.length
        continue
      }
      const { start, rows } = request.updateCells
      for (const [down, { values }] of rows.entries()) {
        for (const [across, { userEnteredValue }] of values.entries()) {
          const value = 'stringValue' in userEnteredValue ? userEnteredValue.stringValue : userEnteredValue.numberValue
          const column = start.columnIndex + across
          const row = start.rowIndex + down
          if (start.sheetId === 1) {
            const person = peopleNow[row - BOARD.headerRow]
            if (person === undefined || column !== FIXED) throw new Error('a cell of the board that is not the app’s')
            person.fixed = String(value)
          } else {
            const cells = requestsNow[row]
            if (cells === undefined || column >= columns) throw new Error('outside the sheet')
            for (let index = cells.length; index < column; index += 1) cells[index] = null
            cells[column] = value
          }
        }
      }
    }
    this.requests = requestsNow
    this.people = peopleNow
    this.columnCount = columns
    this.written.push([...requests])
  }

  readonly fetch: typeof fetch = async (input, init) => {
    await Promise.resolve()
    const url = new URL(input instanceof Request ? input.url : input)
    if (url.host === 'oauth2.googleapis.com') {
      this.tokens.push(new URLSearchParams(init?.body instanceof URLSearchParams ? init.body : ''))
      return this.failing.token === undefined ? Response.json({ access_token: 'token', expires_in: 3599 }) : new Response(null, { status: this.failing.token })
    }
    if (new Headers(init?.headers).get('authorization') !== 'Bearer token') return new Response(null, { status: 401 })
    if (init?.method === 'POST') {
      await this.before('write')
      const { write } = this.failing
      if (typeof write === 'number') return new Response(null, { status: write })
      const { requests }: { requests: SheetRequest[] } = JSON.parse(typeof init.body === 'string' ? init.body : '{}')
      this.#write(requests)
      if (write === 'cut') throw new Error('the connection was lost')
      return Response.json({ replies: [] })
    }
    await this.before('read')
    this.reads += 1
    return this.failing.read === undefined ? Response.json(this.#answer()) : new Response(null, { status: this.failing.read })
  }
}

/** A key file as Google gives one, of a key made for the test. */
export async function fakeKey(): Promise<{ readonly json: string; readonly publicKey: CryptoKey }> {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ['sign', 'verify'])
  const bytes = new Uint8Array(await crypto.subtle.exportKey('pkcs8', pair.privateKey))
  const pem = `-----BEGIN PRIVATE KEY-----\n${(btoa(String.fromCharCode(...bytes)).match(/.{1,64}/g) ?? []).join('\n')}\n-----END PRIVATE KEY-----\n`
  return { json: JSON.stringify({ type: 'service_account', client_email: 'sync@example.iam.gserviceaccount.com', private_key: pem }), publicKey: pair.publicKey }
}
