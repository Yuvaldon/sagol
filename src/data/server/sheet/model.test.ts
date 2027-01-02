import { COMPANY_SHEET } from '@config'
import type { LeaveId, SoldierId } from '@contracts'
import { addDays, boardDifferences, compareDates, planSheet, type SheetLeave, type SheetPlan, type SheetSoldier, type SheetWritten } from '@domain'
import { describe, expect, it } from 'vitest'
import { FakeSheet, fakeKey } from './fakeSheet'
import { createGoogleSheet } from './google'
import { readSheet, requestsOf } from './layout'

// A long life of the sync, in many orders (D-600): leaves come, move, are cut, cancelled and given back, and people write in the
// sheet beside it. Whatever came before, one run later the board says what the app says, or tells where it does not.

const FIRST_DAY = '2026-12-30'
const DAYS = 70
const NAMES = Array.from({ length: 18 }, (_, index) => `חייל מספר ${String(index + 1)}`)
const SERVES = [{ valid_from: '2027-01-03', valid_to: '2027-03-02' }]
const key = fakeKey()

/** Numbers by chance that are the same each time (mulberry32), so a failure can be run again. */
function chance(seed: number) {
  let state = seed
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
  return { below: (limit: number) => Math.floor(next() * limit), of: <T>(items: readonly T[]): T | undefined => items[Math.floor(next() * items.length)] }
}

async function world(seed: number) {
  const random = chance(seed)
  const sheet = new FakeSheet({
    people: NAMES.map((name, index) => ({ name, base: (day: number) => (day + (index % 2) * 7) % 14 < 8 })),
    firstDay: FIRST_DAY,
    dayCount: DAYS,
    rowCount: 400,
  })
  const service = createGoogleSheet({ sheetId: 'x', key: (await key).json, fetch: sheet.fetch, time: { now: () => '2027-01-02T10:00:00.000Z' }, wait: () => Promise.resolve() })
  const leaves = new Map<string, SheetLeave[]>(NAMES.map((name) => [name, []]))
  const overruled = new Set<string>()
  let marked = new Set<SoldierId>()
  let memory: readonly SheetWritten[] = []
  let count = 0
  const soldiers = (): SheetSoldier[] =>
    NAMES.map((name) => ({
      soldier_id: name as SoldierId,
      sheet_name: name,
      is_marked: marked.has(name as SoldierId),
      is_overruled: overruled.has(name),
      serves: SERVES,
      leaves: leaves.get(name) ?? [],
    }))

  /** A step of the app: a leave is given, moved, taken away or given back. */
  function change(): void {
    const name = random.of(NAMES) ?? ''
    const own = leaves.get(name) ?? []
    const start_date = addDays(FIRST_DAY, random.below(DAYS + 6) - 3)
    const days = { start_date, end_date: addDays(start_date, random.below(8)) }
    const at = random.below(own.length)
    const old = own[at]
    if (old === undefined || random.below(3) === 0) {
      count += 1
      own.push({ id: `leave-${String(count)}` as LeaveId, ...days, is_away: true })
    } else if (random.below(2) === 0) own[at] = { ...old, ...days }
    else own[at] = { ...old, is_away: !old.is_away }
    leaves.set(name, own)
  }

  async function run(): Promise<{ plan: SheetPlan; differences: ReturnType<typeof boardDifferences> }> {
    const reading = await readSheet(service)
    const plan = planSheet(soldiers(), reading.state, memory)
    await service.write(requestsOf(plan, reading.places))
    memory = plan.written
    marked = new Set(plan.marked)
    overruled.clear()
    return { plan, differences: boardDifferences(soldiers(), (await readSheet(service)).board) }
  }

  return { random, sheet, leaves, overruled, change, run }
}

describe('the sync over a long life (D-600)', () => {
  it.each([1, 2, 3])('keeps the board equal whatever the app goes through (%i)', async (seed) => {
    const { random, change, run, sheet } = await world(seed)
    for (let round = 0; round < 15; round += 1) {
      for (let step = random.below(6); step >= 0; step -= 1) change()
      const { plan, differences } = await run()
      expect(plan.differences).toEqual([])
      expect(differences).toEqual([])
      // Nothing is left to do, and no leave has two rows.
      const again = await run()
      expect([again.plan.writes, again.plan.marks]).toEqual([[], []])
      const ids = sheet.rows().map((row) => row.id)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it.each([11, 12, 13])('never writes over what a person wrote, tells of each difference, and ends it when asked (%i)', async (seed) => {
    const { random, change, run, sheet, leaves, overruled } = await world(seed)
    await run()
    for (let round = 0; round < 15; round += 1) {
      for (let step = random.below(4); step > 0; step -= 1) change()
      const rows = sheet.rows()
      const row = random.of(rows)
      const cells = row === undefined ? undefined : sheet.requests[row.row]
      const act = random.below(6)
      if (row !== undefined && cells !== undefined && act === 0) cells[5] = Number(cells[5]) + 1
      else if (row !== undefined && act === 1) sheet.requests[row.row] = []
      else if (act === 2) sheet.requests.splice(1, 0, [])
      else if (act === 3) sheet.add({ name: random.of(NAMES) ?? '', start: addDays(FIRST_DAY, random.below(60)), end: null, status: random.of(['אושרה', 'ממתינה', 'נדחתה']) ?? '' })
      else if (act === 4) sheet.requests = [...sheet.requests.slice(0, 1), ...sheet.requests.slice(1).toReversed()]
      else if (cells !== undefined) cells[8] = 'נדחתה'
      // Hand rows, and rows of ours that were changed: what they say must still be there after the run, but for what is taken over.
      const before = sheet.rows()
      const { plan } = await run()
      const taken = new Set(plan.writes.map((write) => write.row))
      for (const one of before) {
        if (!taken.has(one.row)) expect(sheet.rows().find((after) => after.row === one.row)).toEqual(one)
      }
      const rejected = before.filter((one) => one.id === '' && one.status !== COMPANY_SHEET.requests.statuses.approved).map((one) => one.row)
      expect(rejected.filter((at) => taken.has(at))).toEqual([])
      // Every day that differs is told of; asked to, all of it is set right but for what waits for its owner's answer.
      for (const { name } of sheet.people) overruled.add(name)
      await run()
      const after = await run()
      const waits = (name: string) => sheet.rows().some((one) => one.name === name && one.status === 'ממתינה')
      for (const difference of after.differences) {
        expect('soldier_id' in difference && waits(difference.soldier_id)).toBe(true)
      }
      expect(after.plan.differences).toEqual([])
    }
    expect([...leaves.values()].flat().every((leave) => compareDates(leave.start_date, leave.end_date) <= 0)).toBe(true)
  })
})
