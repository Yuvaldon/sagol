import {
  IssueCode,
  LinkSheetInput,
  MatchSheetPersonInput,
  OverruleSheetInput,
  SetSheetActiveInput,
  SheetOverview,
  type DataCommands,
  type DataRepositories,
  type OrganizationId,
  type SheetDifference,
  type SheetLink,
  type SheetPerson,
  type SoldierId,
  type TableName,
  type TableRow,
} from '@contracts'
import { mayLinkSheet, soldiersOfSheet, type SheetSource } from '@domain'
import { loadActorScope, type ActorScope } from './actor'
import type { LocalDependencies } from './dependencies'
import { asResult, fail, failValidation, parseInput, parsedRow } from './failure'
import { POLICY_TABLES } from './snapshot'
import { tableOf, type Store } from './store'

// The sync to the company's sheet, as an administrator steers it (D-600): a command only says what is wanted, and the run of
// the server (`data/server/sheet`) reads and writes. Where the deploy offers no sheet there is nothing to see or to link.

export const SHEET_SOURCE_TABLES = [
  'soldiers',
  'units',
  'unit_memberships',
  'deployments',
  'deployment_members',
  'leaves',
  'leave_types',
  'sheet_links',
  'sheet_people',
] as const satisfies readonly TableName[]

const SHEET_TABLES: readonly TableName[] = [...new Set<TableName>([...POLICY_TABLES, ...SHEET_SOURCE_TABLES, 'sheet_rows'])]

async function rowsOf<T extends TableName>(database: Store, table: T, organizationId: OrganizationId): Promise<TableRow<T>[]> {
  const rows = await tableOf(database, table).where('organization_id').equals(organizationId).toArray()
  return rows.map((row) => parsedRow(table, row))
}

/** The app's side of the sync, from one consistent state. */
export async function loadSheetSource(database: Store, organizationId: OrganizationId): Promise<SheetSource> {
  return {
    soldiers: await rowsOf(database, 'soldiers', organizationId),
    units: await rowsOf(database, 'units', organizationId),
    unit_memberships: await rowsOf(database, 'unit_memberships', organizationId),
    deployments: await rowsOf(database, 'deployments', organizationId),
    deployment_members: await rowsOf(database, 'deployment_members', organizationId),
    leaves: await rowsOf(database, 'leaves', organizationId),
    leave_types: await rowsOf(database, 'leave_types', organizationId),
    sheet_people: await rowsOf(database, 'sheet_people', organizationId),
  }
}

const linkOf = async (database: Store, organizationId: OrganizationId): Promise<SheetLink | null> => (await rowsOf(database, 'sheet_links', organizationId))[0] ?? null

const personOf = async (database: Store, organizationId: OrganizationId, soldierId: SoldierId): Promise<SheetPerson | undefined> =>
  (await rowsOf(database, 'sheet_people', organizationId)).find((person) => person.soldier_id === soldierId)

export function createSheetRepository(dependencies: LocalDependencies): DataRepositories['sheet'] {
  const { database, sheet } = dependencies
  return {
    overview: () =>
      asResult(() =>
        database.transaction('r', SHEET_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          if (sheet === undefined || !mayLinkSheet(scope.context, scope.soldier_id)) return null
          const source = await loadSheetSource(database, scope.organization_id)
          return SheetOverview.parse({
            link: await linkOf(database, scope.organization_id),
            people: source.sheet_people,
            unmatched: soldiersOfSheet(source).unmatched.map((soldier) => soldier.id),
            read_at: scope.now,
          })
        }),
      ),
  }
}

export function createSheetCommands(dependencies: LocalDependencies): DataCommands['sheet'] {
  const { database, changes, sheet } = dependencies

  /** One command of an administrator, on the link there is. */
  async function onLink<T extends SheetLink | SheetPerson>(
    table: 'sheet_links' | 'sheet_people',
    work: (scope: ActorScope, link: SheetLink) => Promise<T>,
  ): Promise<T> {
    const written = await database.transaction('rw', SHEET_TABLES, async () => {
      const scope = await loadActorScope(dependencies)
      if (!mayLinkSheet(scope.context, scope.soldier_id)) return fail({ code: 'forbidden' })
      const link = await linkOf(database, scope.organization_id)
      if (link === null) return fail({ code: 'not_found' })
      return work(scope, link)
    })
    changes.publish([{ table, ids: [written.id] }])
    return written
  }

  return {
    link: (raw) =>
      asResult(async () => {
        const input = parseInput(LinkSheetInput, raw)
        const written = await database.transaction('rw', SHEET_TABLES, async () => {
          const scope = await loadActorScope(dependencies)
          if (!mayLinkSheet(scope.context, scope.soldier_id)) return fail({ code: 'forbidden' })
          if (sheet === undefined) return fail({ code: 'not_found' })
          const before = await linkOf(database, scope.organization_id)
          if (before !== null && before.sheet_id === sheet.sheet_id) return before
          // Another file: nothing that is remembered of the one before it is true of this one. The names stay, as they are people's.
          if (before !== null) {
            const rows = await rowsOf(database, 'sheet_rows', scope.organization_id)
            await tableOf(database, 'sheet_rows').bulkDelete(rows.map((row) => row.leave_id))
            const people = await rowsOf(database, 'sheet_people', scope.organization_id)
            await tableOf(database, 'sheet_people').bulkPut(people.map((person) => ({ ...person, is_marked: false, is_overruled: false })))
          }
          const link = parsedRow('sheet_links', {
            id: before?.id ?? input.id,
            organization_id: scope.organization_id,
            sheet_id: sheet.sheet_id,
            is_active: false,
            started_at: null,
            names: [],
            steps: [],
            differences: [],
            failure: null,
            failing_since: null,
            checked_at: null,
            equal_at: null,
            asked_at: null,
            leased_until: null,
            created_at: before?.created_at ?? scope.now,
            created_by: before?.created_by ?? scope.soldier_id,
            changed_at: scope.now,
            changed_by: scope.soldier_id,
          })
          await tableOf(database, 'sheet_links').put(link)
          return link
        })
        changes.publish([{ table: 'sheet_links', ids: [written.id] }])
        return written
      }),
    match: (raw) =>
      asResult(async () => {
        const input = parseInput(MatchSheetPersonInput, raw)
        return onLink('sheet_people', async (scope, link) => {
          const soldier = await tableOf(database, 'soldiers').get(input.soldier_id)
          if (soldier === undefined || soldier.organization_id !== scope.organization_id || soldier.archived_at !== null) return fail({ code: 'not_found' })
          const people = await rowsOf(database, 'sheet_people', scope.organization_id)
          const before = people.find((person) => person.soldier_id === input.soldier_id)
          if (before !== undefined && before.sheet_name === input.sheet_name) return before
          if (input.sheet_name !== null) {
            if (!link.names.includes(input.sheet_name)) return failValidation([{ path: ['sheet_name'], code: IssueCode.enum.invalid_value }])
            if (people.some((person) => person.sheet_name === input.sheet_name)) return failValidation([{ path: ['sheet_name'], code: IssueCode.enum.already_exists }])
          }
          const person = parsedRow('sheet_people', {
            id: before?.id ?? crypto.randomUUID(),
            organization_id: scope.organization_id,
            ...input,
            is_marked: false,
            is_overruled: false,
          })
          await tableOf(database, 'sheet_people').put(person)
          return person
        })
      }),
    setActive: (raw) =>
      asResult(async () => {
        const { is_active } = parseInput(SetSheetActiveInput, raw)
        return onLink('sheet_links', async (scope, link) => {
          const isLost = (difference: SheetDifference) => difference.kind === 'lost_row'
          if (link.is_active === is_active && !(is_active && link.differences.some(isLost))) return link
          // Nobody starts what they could not first see: what it would write is listed by a run that read the sheet.
          if (is_active && (link.checked_at === null || link.failure !== null)) return failValidation([{ path: ['is_active'], code: IssueCode.enum.invalid_value }])
          const after = parsedRow('sheet_links', {
            ...link,
            is_active,
            started_at: is_active ? (link.started_at ?? scope.now) : link.started_at,
            steps: is_active ? [] : link.steps,
            // Starting, also while it goes on, says that the rows others lost were seen to.
            differences: is_active ? link.differences.filter((difference) => !isLost(difference)) : link.differences,
            changed_at: scope.now,
            changed_by: scope.soldier_id,
          })
          await tableOf(database, 'sheet_links').put(after)
          return after
        })
      }),
    overrule: (raw) =>
      asResult(async () => {
        const { soldier_id } = parseInput(OverruleSheetInput, raw)
        return onLink('sheet_people', async (scope) => {
          const person = await personOf(database, scope.organization_id, soldier_id)
          if (person === undefined || person.sheet_name === null) return fail({ code: 'not_found' })
          const after = { ...person, is_overruled: true }
          await tableOf(database, 'sheet_people').put(after)
          return after
        })
      }),
  }
}
