import { COMPANY_SHEET, NOTIFICATIONS } from '@config'
import {
  SheetFailure,
  type DataChange,
  type OrganizationId,
  type SheetDifference,
  type SheetLink,
  type SheetPerson,
  type SheetRow,
  type SheetRowFacts,
  type SheetStep,
  type SoldierId,
  type TableName,
  type TimeSource,
} from '@contracts'
import {
  boardDifferences,
  compareInstants,
  instantAt,
  lostRows,
  matchNames,
  millisecondsUntil,
  planSheet,
  soldiersOfSheet,
  type SheetPlan,
  type SheetSoldier,
} from '@domain'
import { parsedRow } from '../../local/failure'
import { loadSheetSource, SHEET_SOURCE_TABLES } from '../../local/sheet'
import { tableOf } from '../../local/store'
import type { Transact } from '../gateway'
import { announceChanges } from '../live'
import { createPostgresStore, type PostgresStore, type SqlClient, type StoreCatalog } from '../postgresStore'
import { RetryRequest, retrying } from '../retry'
import { SheetServiceError, type SheetService } from './google'
import { readSheet, requestsOf, type SheetReading } from './layout'

// One run of the sync (D-600): read the sheet, work out what it should say, write the difference, read it again, and keep what
// was found. It is never told what changed: it works it out from the approved leaves each time, so a run that was lost or cut is
// made up for by the next one. One run at a time for each link; a change that comes meanwhile makes it go round again.

export interface SheetRunDependencies {
  readonly transact: Transact
  readonly catalog: StoreCatalog
  readonly time: TimeSource
  /** The file this deploy may write to, and nothing but it. */
  readonly sheet_id: string
  readonly service: SheetService
  readonly wait: (milliseconds: number) => Promise<void>
  /** The function's log: counts and codes only, never a name or a day (D-335). */
  readonly log: (line: string) => void
}

/** What a commit may write that the sheet has to say too. */
const MATTERS: readonly TableName[] = SHEET_SOURCE_TABLES
/** What an administrator does on the sync's own page: nothing of it is taken back in a few seconds. */
const STEERING: readonly TableName[] = ['sheet_links', 'sheet_people']

type Written = Pick<SheetRow, 'leave_id' | 'sheet_name' | 'start_date' | 'end_date' | 'status' | 'sending'>

interface Taken {
  readonly link: SheetLink
  readonly soldiers: readonly SheetSoldier[]
  readonly unmatched: ReturnType<typeof soldiersOfSheet>['unmatched']
  readonly people: readonly SheetPerson[]
  readonly remembered: readonly SheetRow[]
}

/** What a run found, to be kept on the link. */
interface Outcome {
  readonly failure: SheetFailure | null
  /** NULL: the sheet was not read, and what the last reading said stays. */
  readonly found: {
    readonly names: readonly string[]
    readonly steps: readonly SheetStep[]
    readonly differences: readonly SheetDifference[]
    readonly is_equal: boolean
  } | null
  /** What was written, to remember; NULL where nothing was. */
  readonly kept: Pick<SheetPlan, 'written' | 'marked'> | null
}

/** The rows of others that an earlier run told were lost, and that nobody has put back: told until the sync is started again. */
function lostBefore({ differences }: SheetLink, { rows }: SheetReading['state']): SheetRowFacts[] {
  const lost = differences.flatMap((difference) => (difference.kind === 'lost_row' ? [difference.found] : []))
  return lost.filter((found) => !rows.some(({ facts }) => facts.name === found.name && facts.start_date === found.start_date))
}

export function createSheetRun(dependencies: SheetRunDependencies) {
  const { transact, catalog, time, sheet_id, service, wait } = dependencies
  const log = (line: Record<string, unknown>) => {
    dependencies.log(JSON.stringify({ sheet: line }))
  }

  /** One transaction over the store; a race that is lost runs it again. */
  async function within<T>(work: (store: PostgresStore, client: SqlClient) => Promise<T>): Promise<T> {
    const done = await retrying(() =>
      transact(async (client) => {
        const store = createPostgresStore(client, catalog)
        try {
          const value = await work(store, client)
          if (store.mustRetry()) throw new RetryRequest()
          return { value }
        } catch (error) {
          throw store.mustRetry() ? new RetryRequest() : error
        }
      }),
    )
    if (done === null) throw new Error('the database did not answer')
    return done.value
  }

  const linkIn = async (store: PostgresStore, organizationId: OrganizationId): Promise<SheetLink | null> => {
    const [row] = await tableOf(store, 'sheet_links').where('organization_id').equals(organizationId).toArray()
    return row === undefined ? null : parsedRow('sheet_links', row)
  }

  /** Takes the link for one run, with everything the run goes by. NULL: another run has it, and will go round again. */
  const take = (organizationId: OrganizationId): Promise<Taken | null> =>
    within(async (store) => {
      const link = await linkIn(store, organizationId)
      if (link === null) return null
      const now = time.now()
      if (link.leased_until !== null && compareInstants(link.leased_until, now) > 0) {
        await tableOf(store, 'sheet_links').put({ ...link, asked_at: now })
        return null
      }
      const held: SheetLink = { ...link, asked_at: null, leased_until: instantAt(millisecondsUntil(instantAt(0), now) + COMPANY_SHEET.leaseMs) }
      await tableOf(store, 'sheet_links').put(held)
      const source = await loadSheetSource(store, organizationId)
      const people = (await tableOf(store, 'sheet_people').where('organization_id').equals(organizationId).toArray()).map((row) => parsedRow('sheet_people', row))
      const remembered = (await tableOf(store, 'sheet_rows').where('organization_id').equals(organizationId).toArray()).map((row) => parsedRow('sheet_rows', row))
      const { matched, unmatched } = soldiersOfSheet(source)
      return { link: held, soldiers: matched, unmatched, people, remembered }
    })

  const rowOf = (organizationId: OrganizationId, written: Written): SheetRow =>
    parsedRow('sheet_rows', { ...written, organization_id: organizationId, written_at: time.now() })

  /**
   * Notes what is about to be written beside what the row says now: a run that is cut here leaves both, and the next one knows
   * either as its own. What it says now and not what was remembered, as the write before this one may have been cut too.
   */
  const noteSending = ({ remembered }: Taken, { state }: SheetReading, plan: SheetPlan): Promise<void> =>
    within(async (store) => {
      const before = new Map(remembered.map((row) => [row.leave_id, row]))
      const found = new Map(state.rows.map(({ row, facts }) => [row, facts]))
      const rows = plan.writes.flatMap((write) => {
        const last = write.kind === 'reject' ? undefined : before.get(write.leave_id)
        const facts = found.get(write.row)
        if (last === undefined || write.kind === 'reject') return []
        const says = facts === undefined || facts.start_date === null ? {} : { sheet_name: facts.name, start_date: facts.start_date, end_date: facts.end_date ?? facts.start_date, status: facts.status }
        return [parsedRow('sheet_rows', { ...last, ...says, sending: write.facts })]
      })
      if (rows.length > 0) await tableOf(store, 'sheet_rows').bulkPut(rows)
    })

  /** Keeps what was found and lets the link go. TRUE: something was asked for meanwhile. */
  const release = (organizationId: OrganizationId, taken: Taken, outcome: Outcome): Promise<boolean> =>
    within(async (store, client) => {
      const link = await linkIn(store, organizationId)
      // Linked to another file, or the run took so long that another one holds the link: nothing of this one is true any more.
      if (link === null || link.sheet_id !== taken.link.sheet_id || link.leased_until === null || taken.link.leased_until === null || compareInstants(link.leased_until, taken.link.leased_until) !== 0) return false
      const now = time.now()
      const { failure, found, kept } = outcome
      if (kept !== null) {
        const stay = new Set(kept.written.map((row) => row.leave_id))
        await tableOf(store, 'sheet_rows').bulkDelete(taken.remembered.filter((row) => !stay.has(row.leave_id)).map((row) => row.leave_id))
        await tableOf(store, 'sheet_rows').bulkPut(kept.written.map((row) => rowOf(organizationId, row)))
        const marked = new Set<SoldierId>(kept.marked)
        const spoken = new Map(taken.soldiers.map((soldier) => [soldier.soldier_id, soldier]))
        const people = (await tableOf(store, 'sheet_people').where('organization_id').equals(organizationId).toArray()).map((row) => parsedRow('sheet_people', row))
        const after = people.flatMap((person) => {
          const soldier = spoken.get(person.soldier_id)
          // Matched to another name meanwhile: what was written is of the one before.
          if (soldier === undefined || soldier.sheet_name !== person.sheet_name) return []
          return [{ ...person, is_marked: marked.has(person.soldier_id), is_overruled: person.is_overruled && !soldier.is_overruled }]
        })
        await tableOf(store, 'sheet_people').bulkPut(after)
      }
      await tableOf(store, 'sheet_links').put(
        parsedRow('sheet_links', {
          ...link,
          leased_until: null,
          asked_at: null,
          failure,
          failing_since: failure === null ? null : (link.failing_since ?? now),
          ...(found === null
            ? {}
            : { names: found.names, steps: found.steps, differences: found.differences, checked_at: now, equal_at: found.is_equal ? now : link.equal_at }),
        }),
      )
      await announceChanges(client, { organizations: [organizationId], identities: new Map() }, [{ table: 'sheet_links', ids: [link.id] }], null)
      return link.asked_at !== null
    })

  /** Whoever has one name in the sheet and nobody else’s is matched without being asked. TRUE: someone was. */
  async function matchAlone(organizationId: OrganizationId, taken: Taken, names: readonly string[]): Promise<boolean> {
    if (taken.unmatched.length === 0) return false
    const matches = matchNames(taken.unmatched, names, taken.people.flatMap(({ sheet_name }) => (sheet_name === null ? [] : [sheet_name])))
    if (matches.size === 0) return false
    await within(async (store) => {
      const people = (await tableOf(store, 'sheet_people').where('organization_id').equals(organizationId).toArray()).map((row) => parsedRow('sheet_people', row))
      const rows = [...matches].flatMap(([soldier_id, sheet_name]) =>
        people.some((person) => person.soldier_id === soldier_id || person.sheet_name === sheet_name)
          ? []
          : [parsedRow('sheet_people', { id: crypto.randomUUID(), organization_id: organizationId, soldier_id, sheet_name, is_marked: false, is_overruled: false })],
      )
      await tableOf(store, 'sheet_people').bulkPut(rows)
    })
    return true
  }

  const foundIn = (reading: SheetReading, { link, soldiers }: Taken, plan: SheetPlan, lost: readonly SheetRowFacts[] = []): NonNullable<Outcome['found']> => {
    const gone = [...lostBefore(link, reading.state), ...lost].map((found): SheetDifference => ({ kind: 'lost_row', found }))
    const differences = [...gone, ...plan.differences, ...boardDifferences(soldiers, reading.board)]
    return {
      names: reading.state.people.map((person) => person.name),
      steps: plan.steps,
      differences,
      is_equal: differences.length === 0 && plan.writes.length === 0 && plan.marks.length === 0 && !plan.is_full,
    }
  }

  async function carryOut(taken: Taken): Promise<Outcome> {
    const { link, soldiers, remembered } = taken
    if (link.sheet_id !== sheet_id) return { failure: SheetFailure.enum.other_file, found: null, kept: null }
    const before = await readSheet(service)
    const plan = planSheet(soldiers, before.state, remembered)
    const failure = plan.is_full ? SheetFailure.enum.full : null
    // Paused, or not started yet: what it would write is listed, and nothing is.
    if (!link.is_active) return { failure, found: foundIn(before, taken, plan), kept: null }
    if (plan.writes.length === 0 && plan.marks.length === 0) return { failure, found: foundIn(before, taken, plan), kept: plan }
    await noteSending(taken, before, plan)
    await service.write(requestsOf(plan, before.places))
    log({ rows: plan.writes.length, marks: plan.marks.length })
    const written = { ...plan, writes: [], marks: [], steps: [] }
    try {
      const after = await readSheet(service)
      const ours = new Set<string>(plan.written.map((row) => row.leave_id))
      const lost = lostRows(before.state, after.state, ours, new Set(plan.writes.filter((write) => write.kind !== 'add').map((write) => write.row)))
      return { failure, found: foundIn(after, taken, written, lost), kept: plan }
    } catch (error) {
      // It was written and is remembered; whether the board says so is for the next run to see.
      return { failure: failureOf(error), found: null, kept: plan }
    }
  }

  function failureOf(error: unknown): SheetFailure {
    return error instanceof SheetServiceError ? error.failure : SheetFailure.enum.internal
  }

  async function runOne(organizationId: OrganizationId): Promise<void> {
    for (let round = 0; round < COMPANY_SHEET.maxRounds; round += 1) {
      let taken = await take(organizationId)
      if (taken === null) return
      let outcome: Outcome
      try {
        outcome = await carryOut(taken)
      } catch (error) {
        outcome = { failure: failureOf(error), found: null, kept: null }
      }
      if (outcome.failure !== null) log({ code: outcome.failure })
      const matched = outcome.found !== null && (await matchAlone(organizationId, taken, outcome.found.names).catch(() => false))
      const asked = await release(organizationId, taken, outcome)
      taken = null
      if (!asked && !matched) return
    }
  }

  async function links(): Promise<readonly SheetLink[]> {
    return within(async (store) => (await tableOf(store, 'sheet_links').toArray()).map((row) => parsedRow('sheet_links', row)))
  }

  async function runWhere(wanted: (link: SheetLink) => boolean): Promise<void> {
    try {
      for (const link of (await links()).filter(wanted)) await runOne(link.organization_id)
    } catch {
      log({ code: 'run_failed' })
    }
  }

  return {
    /** After a commit: what a person may still take back is waited for, as an answer that is news is (D-529). */
    async onChange(changes: readonly DataChange[]): Promise<void> {
      const tables = new Set(changes.map((change) => change.table))
      const steering = STEERING.some((table) => tables.has(table))
      if (!steering && !MATTERS.some((table) => tables.has(table))) return
      if (!steering) await wait(NOTIFICATIONS.answerHoldMs)
      await runWhere((link) => steering || link.is_active)
    },
    /** The job's knock: whoever it was, a sheet that was read a moment ago is not read again. */
    async onKnock(): Promise<void> {
      await runWhere((link) => link.checked_at === null || millisecondsUntil(link.checked_at, time.now()) >= COMPANY_SHEET.knockGapMs)
    },
  }
}
