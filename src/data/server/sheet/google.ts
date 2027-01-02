import { COMPANY_SHEET } from '@config'
import type { SheetFailure, TimeSource } from '@contracts'
import { instantAt, millisecondsUntil } from '@domain'
import { z } from 'zod'
import { encodeBase64Url } from '../webPush'

// Google Sheets over its REST API (D-600), as the account the sheet was shared with. Only standard Web Crypto and `fetch`, so
// the same code runs in the server function and in the tests.

const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const SHEETS_URL = 'https://sheets.googleapis.com/v4/spreadsheets'
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets'
const TOKEN_SECONDS = 3_600
/** A token this close to its end is not used for another call. */
const TOKEN_MARGIN_MS = 300_000
const SIGNING = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' } as const
const encoder = new TextEncoder()

/** The service did not do as it was asked. After `unreachable` it may have been done all the same. */
export class SheetServiceError extends Error {
  readonly failure: Extract<SheetFailure, 'unreachable' | 'refused' | 'layout'>

  constructor(failure: SheetServiceError['failure'], detail: string) {
    super(`sheet_${failure}: ${detail}`)
    this.failure = failure
  }
}

/** What a cell shows: a text, a number (a date is one), TRUE or FALSE, `error`, or nothing. */
export type CellValue = string | number | boolean | { readonly error: true } | null

export interface SheetTab {
  readonly id: number
  readonly rowCount: number
  readonly columnCount: number
  /** From the first row and the first column. */
  readonly rows: readonly (readonly CellValue[])[]
}

/** A change of cells, in the words of the service: counted from 0. */
export type SheetRequest =
  | { readonly appendDimension: { readonly sheetId: number; readonly dimension: 'COLUMNS'; readonly length: number } }
  | {
      readonly updateCells: {
        readonly start: { readonly sheetId: number; readonly rowIndex: number; readonly columnIndex: number }
        readonly rows: readonly { readonly values: readonly { readonly userEnteredValue: { readonly stringValue: string } | { readonly numberValue: number } }[] }[]
        readonly fields: 'userEnteredValue'
      }
    }

/** The port the sync reads and writes through. */
export interface SheetService {
  /** The named tabs as they stand at one moment; one that is not there fails as `layout`. */
  read(tabs: readonly string[]): Promise<ReadonlyMap<string, SheetTab>>
  /** All of it or nothing. */
  write(requests: readonly SheetRequest[]): Promise<void>
}

const ServiceAccount = z.object({ client_email: z.email(), private_key: z.string().startsWith('-----BEGIN PRIVATE KEY-----') })
const TokenAnswer = z.object({ access_token: z.string().min(1) })
const Extended = z.object({ stringValue: z.string().optional(), numberValue: z.number().optional(), boolValue: z.boolean().optional(), errorValue: z.unknown().optional() })
const Spreadsheet = z.object({
  sheets: z.array(
    z.object({
      properties: z.object({
        sheetId: z.number().default(0),
        title: z.string(),
        gridProperties: z.object({ rowCount: z.number(), columnCount: z.number() }),
      }),
      data: z
        .array(z.object({ rowData: z.array(z.object({ values: z.array(z.object({ effectiveValue: Extended.optional() })).default([]) })).default([]) }))
        .default([]),
    }),
  ),
})

function valueOf(cell: z.infer<typeof Extended> | undefined): CellValue {
  if (cell === undefined) return null
  if (cell.errorValue !== undefined) return { error: true }
  return cell.stringValue ?? cell.numberValue ?? cell.boolValue ?? null
}

export interface GoogleSheetDependencies {
  /** The file's id, from its address. */
  readonly sheetId: string
  /** `SHEET_KEY`: the key file of the account, as Google gives it. */
  readonly key: string
  readonly fetch: typeof fetch
  readonly time: TimeSource
  readonly wait: (milliseconds: number) => Promise<void>
}

/** Answers that say that nothing was done and that asking again later may help. */
const BUSY = new Set([429, 503])
/** Answers that say that the account may not, or that there is no such file. */
const REFUSED = new Set([401, 403, 404])

export function createGoogleSheet({ sheetId, key, fetch, time, wait }: GoogleSheetDependencies): SheetService {
  const address = `${SHEETS_URL}/${encodeURIComponent(sheetId)}`
  let token: { readonly value: string; readonly until: number } | null = null

  const nowMs = () => millisecondsUntil(instantAt(0), time.now())

  /** One answer, of whatever status; one that never came is `unreachable`. */
  async function ask(url: string, init: RequestInit): Promise<Response> {
    try {
      return await fetch(url, { ...init, redirect: 'manual', signal: AbortSignal.timeout(COMPANY_SHEET.requestTimeoutMs) })
    } catch {
      throw new SheetServiceError('unreachable', 'no answer')
    }
  }

  /** The body of a good answer. A busy service is asked again; any other is told apart by its status, and its words are dropped. */
  async function answered(url: string, init: () => Promise<RequestInit>): Promise<unknown> {
    for (const pause of [...COMPANY_SHEET.retryWaitsMs, null]) {
      const response = await ask(url, await init())
      if (response.ok) {
        try {
          return await response.json()
        } catch {
          throw new SheetServiceError('unreachable', 'the answer was cut')
        }
      }
      await response.body?.cancel()
      if (BUSY.has(response.status) && pause !== null) {
        await wait(pause)
        continue
      }
      const status = String(response.status)
      if (REFUSED.has(response.status)) throw new SheetServiceError('refused', status)
      if (response.status === 400) throw new SheetServiceError('layout', status)
      throw new SheetServiceError('unreachable', status)
    }
    throw new SheetServiceError('unreachable', 'busy')
  }

  /** The key is read when it is first used, so one that was pasted wrong shows as a refusal and stops nothing else. */
  function accountOf(): z.infer<typeof ServiceAccount> {
    try {
      return ServiceAccount.parse(JSON.parse(key))
    } catch {
      throw new SheetServiceError('refused', 'the key')
    }
  }

  /** A JWT that the account signs for itself (RFC 7523), exchanged for an hour's token. */
  async function askToken(now: number): Promise<string> {
    const account = accountOf()
    const seconds = Math.floor(now / 1000)
    const part = (value: object) => encodeBase64Url(encoder.encode(JSON.stringify(value)))
    const claims = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: account.client_email, scope: SCOPE, aud: TOKEN_URL, iat: seconds, exp: seconds + TOKEN_SECONDS })}`
    const pem = account.private_key.replace(/-----[A-Z ]+-----/g, '').replace(/\s/g, '')
    const signer = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (char) => char.charCodeAt(0)), SIGNING, false, ['sign'])
    const signature = new Uint8Array(await crypto.subtle.sign(SIGNING, signer, encoder.encode(claims)))
    const body = new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${claims}.${encodeBase64Url(signature)}` })
    try {
      return TokenAnswer.parse(await answered(TOKEN_URL, () => Promise.resolve({ method: 'POST', body }))).access_token
    } catch (error) {
      // A key that was taken away is answered as a request that is wrong, which here is a refusal.
      if (error instanceof SheetServiceError && error.failure === 'layout') throw new SheetServiceError('refused', 'the key')
      throw error
    }
  }

  async function headers(): Promise<Record<string, string>> {
    const now = nowMs()
    if (token === null || token.until <= now) token = { value: await askToken(now), until: now + TOKEN_SECONDS * 1000 - TOKEN_MARGIN_MS }
    return { authorization: `Bearer ${token.value}` }
  }

  return {
    async read(tabs) {
      const url = new URL(address)
      for (const tab of tabs) url.searchParams.append('ranges', `'${tab}'`)
      url.searchParams.set('fields', 'sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)),data(rowData(values(effectiveValue))))')
      const body = Spreadsheet.safeParse(await answered(url.href, async () => ({ headers: await headers() })))
      if (!body.success) throw new SheetServiceError('layout', 'not a sheet')
      const found = new Map<string, SheetTab>()
      for (const { properties, data } of body.data.sheets) {
        const rows = (data[0]?.rowData ?? []).map((row) => row.values.map((cell) => valueOf(cell.effectiveValue)))
        found.set(properties.title, { id: properties.sheetId, rowCount: properties.gridProperties.rowCount, columnCount: properties.gridProperties.columnCount, rows })
      }
      if (!tabs.every((tab) => found.has(tab))) throw new SheetServiceError('layout', 'a tab is gone')
      return found
    },
    async write(requests) {
      await answered(`${address}:batchUpdate`, async () => ({
        method: 'POST',
        headers: { ...(await headers()), 'content-type': 'application/json' },
        body: JSON.stringify({ requests }),
      }))
    },
  }
}
