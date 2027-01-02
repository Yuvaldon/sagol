import { COMPANY_SHEET } from '@config'
import type { LeaveId } from '@contracts'
import type { SheetPlan } from '@domain'
import { beforeEach, describe, expect, it } from 'vitest'
import { decodeBase64Url } from '../webPush'
import { FakeSheet, fakeKey } from './fakeSheet'
import { createGoogleSheet, SheetServiceError, type SheetService } from './google'
import { readSheet, requestsOf } from './layout'

const key = fakeKey()
const NAME = 'דן גל'
let sheet: FakeSheet
let waited: number[]
let now: string
let service: SheetService

beforeEach(async () => {
  sheet = new FakeSheet({ people: [{ name: NAME }, { name: 'אחר', calledUp: false }], firstDay: '2027-01-03', dayCount: 10 })
  waited = []
  now = '2027-01-02T10:00:00.000Z'
  service = createGoogleSheet({
    sheetId: 'the-file',
    key: (await key).json,
    fetch: sheet.fetch,
    time: { now: () => now },
    wait: (milliseconds) => {
      waited.push(milliseconds)
      return Promise.resolve()
    },
  })
})

const failureOf = async (work: Promise<unknown>) => {
  const error: unknown = await work.then(
    () => null,
    (reason: unknown) => reason,
  )
  if (!(error instanceof SheetServiceError)) throw new Error(`not a refusal of the service: ${String(error)}`)
  return error.failure
}

describe('createGoogleSheet (D-600)', () => {
  it('signs in as the account of the key, once an hour', async () => {
    await readSheet(service)
    await readSheet(service)
    expect(sheet.tokens).toHaveLength(1)
    const assertion = sheet.tokens[0]?.get('assertion') ?? ''
    const [header = '', claims = '', signature = ''] = assertion.split('.')
    const decoded = (part: string): unknown => JSON.parse(new TextDecoder().decode(decodeBase64Url(part)))
    expect(decoded(header)).toEqual({ alg: 'RS256', typ: 'JWT' })
    expect(decoded(claims)).toEqual({
      iss: 'sync@example.iam.gserviceaccount.com',
      scope: 'https://www.googleapis.com/auth/spreadsheets',
      aud: 'https://oauth2.googleapis.com/token',
      iat: 1_798_884_000,
      exp: 1_798_887_600,
    })
    const signed = new TextEncoder().encode(`${header}.${claims}`)
    expect(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', (await key).publicKey, decodeBase64Url(signature), signed)).toBe(true)
    now = '2027-01-02T10:56:00.000Z'
    await readSheet(service)
    expect(sheet.tokens).toHaveLength(2)
  })

  it('asks a busy service again, and gives up as one that is not reached', async () => {
    sheet.failing = { read: 429 }
    sheet.before = () => {
      if (waited.length === 2) sheet.failing = {}
    }
    await readSheet(service)
    expect(waited).toEqual(COMPANY_SHEET.retryWaitsMs.slice(0, 2))
    sheet.before = () => undefined
    sheet.failing = { read: 503 }
    expect(await failureOf(readSheet(service))).toBe('unreachable')
  })

  it('tells a refusal, a wrong request and a service that is down apart, and does not repeat a write that may have been done', async () => {
    for (const [status, failure] of [[403, 'refused'], [404, 'refused'], [400, 'layout'], [500, 'unreachable']] as const) {
      sheet.failing = { read: status }
      expect(await failureOf(readSheet(service))).toBe(failure)
    }
    sheet.failing = { token: 400 }
    now = '2027-01-02T12:00:00.000Z'
    expect(await failureOf(readSheet(service))).toBe('refused')
    sheet.failing = { write: 'cut' }
    expect(await failureOf(service.write([]))).toBe('unreachable')
    expect(sheet.written).toHaveLength(1)
    expect(waited).toEqual([])
  })

  it('takes a key that reads as none for a refusal', async () => {
    const wrong = createGoogleSheet({ sheetId: 'x', key: 'not a key', fetch: sheet.fetch, time: { now: () => now }, wait: () => Promise.resolve() })
    expect(await failureOf(readSheet(wrong))).toBe('refused')
  })

  it('never tells the key or the answer in what it throws', async () => {
    sheet.failing = { read: 403 }
    const message = await readSheet(service).catch((error: unknown) => String(error))
    expect(message).toBe('Error: sheet_refused: 403')
  })
})

describe('readSheet (D-600)', () => {
  it('reads rows, people, empty rows and the board', async () => {
    sheet.add({ name: NAME, start: '2027-01-05', end: null })
    sheet.add({ name: NAME, start: '2027-01-07', end: '2027-01-08', status: 'ממתינה' })
    const { state, board, places } = await readSheet(service)
    expect(state.rows).toEqual([
      { row: 1, leave_id: null, facts: { name: NAME, start_date: '2027-01-05', end_date: null, status: 'approved' } },
      { row: 2, leave_id: null, facts: { name: NAME, start_date: '2027-01-07', end_date: '2027-01-08', status: 'other' } },
    ])
    expect(state.free.slice(0, 2)).toEqual([3, 4])
    expect(state.people).toEqual([{ row: 4, name: NAME, is_marked: false }, { row: 5, name: 'אחר', is_marked: false }])
    expect(state.days).toEqual({ start_date: '2027-01-03', end_date: '2027-01-12' })
    expect(board.people.get(NAME)).toEqual(['present', 'present', 'away', ...Array.from({ length: 7 }, () => 'present')])
    expect(new Set(board.people.get('אחר'))).toEqual(new Set(['none']))
    expect(places).toMatchObject({ addsId: true, id: sheet.columnCount })
  })

  it('gives the gaps only after the rows at the end, and no row that holds anything', async () => {
    for (const day of ['05', '06', '07']) sheet.add({ name: NAME, start: `2027-01-${day}`, end: null })
    sheet.requests[2] = []
    sheet.requests[5] = [null, null, null, null, null, null, null, 'a note']
    const { state } = await readSheet(service)
    expect(state.free[0]).toBe(4)
    expect(state.free).not.toContain(5)
    expect(state.free.at(-1)).toBe(2)
  })

  it('finds a column that was moved, and stops at one that is gone, doubled or renamed', async () => {
    sheet.add({ name: NAME, start: '2027-01-05', end: '2027-01-06' })
    for (const cells of sheet.requests) cells.unshift(null)
    sheet.columnCount += 1
    expect((await readSheet(service)).state.rows).toMatchObject([{ facts: { name: NAME, start_date: '2027-01-05' } }])
    const headers = sheet.requests[0] ?? []
    headers[9] = 'מצב'
    expect(await failureOf(readSheet(service))).toBe('layout')
    headers[9] = 'שם'
    expect(await failureOf(readSheet(service))).toBe('layout')
  })
})

describe('requestsOf (D-600)', () => {
  const write = async (plan: Partial<SheetPlan>) => {
    await service.write(requestsOf({ writes: [], marks: [], ...plan }, (await readSheet(service)).places))
  }

  it('adds the app’s column once, writes a whole row with the one reason there is, and adopts one without touching it', async () => {
    const facts = { name: NAME, start_date: '2027-01-05', end_date: '2027-01-06', status: 'approved' } as const
    await write({ writes: [{ kind: 'add', row: 3, leave_id: 'a' as LeaveId, facts }] })
    expect(sheet.rows()).toEqual([{ row: 3, name: NAME, start: '2027-01-05', end: '2027-01-06', reason: 'יציאה', status: 'אושרה', id: 'a' }])
    const columns = sheet.columnCount
    sheet.add({ name: NAME, start: '2027-01-08', end: '2027-01-08', reason: 'חתונה' })
    await write({ writes: [{ kind: 'adopt_days', row: 1, leave_id: 'b' as LeaveId, facts: { ...facts, start_date: '2027-01-07', end_date: '2027-01-09' } }], marks: [] })
    expect(sheet.rows()[0]).toEqual({ row: 1, name: NAME, start: '2027-01-07', end: '2027-01-09', reason: 'חתונה', status: 'אושרה', id: 'b' })
    expect(sheet.columnCount).toBe(columns)
    await write({ writes: [{ kind: 'reject', row: 1 }], marks: [{ row: 4, soldier_id: 'x' as never }] })
    expect(sheet.rows()[0]?.status).toBe('נדחתה')
    expect(sheet.people[0]?.fixed).toBe('אבגדהוש')
  })
})
