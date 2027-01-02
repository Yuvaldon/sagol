import { COMPANY_SHEET } from '@config'
import { SheetLinkId, type Result, type SheetDifference, type SheetFailure, type SheetLink, type SheetOverview, type SheetPerson, type SheetStep, type Soldier, type SoldierId, type Timestamp } from '@contracts'
import { compareDates, sheetHealth, type DateRange, type SheetHealth } from '@domain'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { useSoldiers } from '../roster/hooks'
import { fullName } from '../roster/roster'
import { usePorts } from '../runtime/context'

// The sync to the company's sheet, as an administrator sees it (D-600): how it stands, and one line for each soldier, those who
// need something first. What a run found is stored by soldier and kind; which of it says something a person can act on, and
// what they may do about it, is worked out here.

type StepOf<Kind extends SheetStep['kind']> = Extract<SheetStep, { readonly kind: Kind }>
type DifferenceOf<Kind extends SheetDifference['kind']> = Extract<SheetDifference, { readonly kind: Kind }>
type LostRow = DifferenceOf<'lost_row'>

/** What a person did to a row of the app's. */
export type RowChange = 'deleted' | 'renamed' | 'moved' | 'status'

/** One thing to read about a soldier: what a run would write, or what it found otherwise. */
export type SheetNote =
  | StepOf<SheetStep['kind']>
  | Exclude<SheetDifference, LostRow | DifferenceOf<'row'>>
  | (DifferenceOf<'row'> & { readonly change: RowChange })

/**
 * How one soldier stands. `unmatched`: nobody said who they are there. `differs`: something there is otherwise than here.
 * `waits`: there is something to write. `equal`: nothing to say. `left_out`: they were said to be nobody there.
 */
export type SheetLineState = 'unmatched' | 'differs' | 'waits' | 'equal' | 'left_out'

const ORDER: readonly SheetLineState[] = ['unmatched', 'differs', 'waits', 'equal', 'left_out']

export interface SheetLine {
  readonly soldier: Soldier
  readonly state: SheetLineState
  /** Somebody has to look: no name was found, or something there is otherwise. */
  readonly needsSomeone: boolean
  /** The name they have there, where it is written otherwise than here. */
  readonly otherName: string | null
  readonly notes: readonly SheetNote[]
  /** What was changed by hand may be written over. */
  readonly mayOverrule: boolean
  /** The app was asked to, and did not write yet. */
  readonly isOverruled: boolean
  /** They may be given a name there, or another one. */
  readonly mayMatch: boolean
}

export interface SheetPage {
  /** NULL: nothing was linked yet. */
  readonly health: SheetHealth | null
  readonly isActive: boolean
  /** When everything was last read as equal. */
  readonly equalAt: Timestamp | null
  readonly failure: SheetFailure | null
  /** What a first run would write; 0 once it goes on. */
  readonly waiting: number
  /** It may be started, or paused. */
  readonly maySwitch: boolean
  readonly lines: readonly SheetLine[]
  /** Rows of others that were gone after a write, for a person to look at. */
  readonly lost: readonly LostRow['found'][]
  readonly mayDismissLost: boolean
  /** The names of the sheet that nobody has. */
  readonly freeNames: readonly string[]
}

const isInside = (inner: DateRange, outer: { readonly start_date: string | null; readonly end_date: string | null }): boolean =>
  outer.start_date !== null && compareDates(outer.start_date, inner.start_date) <= 0 && compareDates(inner.end_date, outer.end_date ?? outer.start_date) <= 0

/** What was done to the row, the thing that matters most first. */
export function rowChangeOf({ start_date, end_date, found }: DifferenceOf<'row'>, sheetName: string): RowChange {
  if (found === null) return 'deleted'
  if (found.name !== sheetName) return 'renamed'
  return found.start_date !== start_date || (found.end_date ?? found.start_date) !== end_date ? 'moved' : 'status'
}

function notesOf(soldierId: SoldierId, sheetName: string | null, link: SheetLink): SheetNote[] {
  const own = link.differences.filter((difference): difference is Exclude<SheetDifference, LostRow> => difference.kind !== 'lost_row' && difference.soldier_id === soldierId)
  const rows = own.filter((difference): difference is DifferenceOf<'row'> => difference.kind === 'row')
  // Days that differ because a row was changed say the same thing twice.
  const isTold = (days: DateRange) => rows.some((row) => isInside(days, row) || (row.found !== null && isInside(days, row.found)))
  return [
    ...own.flatMap((difference): SheetNote[] => {
      if (difference.kind === 'row') return [{ ...difference, change: rowChangeOf(difference, sheetName ?? '') }]
      return difference.kind === 'days' && isTold(difference) ? [] : [difference]
    }),
    ...(link.is_active ? [] : link.steps.filter((step) => step.soldier_id === soldierId)),
  ]
}

/** What writing again what the app says puts right; the rest is settled by a name, or in the sheet itself. */
const OVERRULED: ReadonlySet<SheetNote['kind']> = new Set<SheetNote['kind']>(['row', 'days', 'unmarked'])
const DIFFERENT: ReadonlySet<SheetNote['kind']> = new Set<SheetNote['kind']>([...OVERRULED, 'not_called_up', 'name_gone'])

function lineOf(soldier: Soldier, person: SheetPerson | undefined, link: SheetLink): SheetLine {
  const name = person?.sheet_name ?? null
  const notes = person === undefined || name === null ? [] : notesOf(soldier.id, name, link)
  // Asked for and not written yet: there is nothing more to do about it.
  const isOverruled = link.is_active && (person?.is_overruled ?? false)
  const state =
    person === undefined ? 'unmatched' : name === null ? 'left_out' : notes.some((note) => DIFFERENT.has(note.kind)) ? 'differs' : notes.length > 0 ? 'waits' : 'equal'
  return {
    soldier,
    state,
    needsSomeone: state === 'unmatched' || (state === 'differs' && !isOverruled),
    otherName: name === null || name === fullName(soldier) ? null : name,
    notes,
    mayOverrule: link.is_active && !isOverruled && notes.some((note) => OVERRULED.has(note.kind)),
    isOverruled,
    mayMatch: link.names.length > 0,
  }
}

/** The page of the sync, of what was read and of the soldiers who are not archived. */
export function sheetPageOf(overview: SheetOverview, soldiers: readonly Soldier[]): SheetPage {
  const { link, people, unmatched } = overview
  const health = sheetHealth(overview, COMPANY_SHEET)
  if (link === null) {
    return { health, isActive: false, equalAt: null, failure: null, waiting: 0, maySwitch: false, lines: [], lost: [], mayDismissLost: false, freeNames: [] }
  }
  const personOf = new Map(people.map((person) => [person.soldier_id, person]))
  const asked = new Set(unmatched)
  // Until the sheet was read its names are not known, so nobody can be said to be missing there.
  const lines = (link.checked_at === null ? [] : soldiers)
    .filter((soldier) => personOf.has(soldier.id) || asked.has(soldier.id))
    .map((soldier) => lineOf(soldier, personOf.get(soldier.id), link))
    .toSorted((a, b) => ORDER.indexOf(a.state) - ORDER.indexOf(b.state) || fullName(a.soldier).localeCompare(fullName(b.soldier)))
  const taken = new Set(people.map((person) => person.sheet_name))
  return {
    health,
    isActive: link.is_active,
    equalAt: link.equal_at,
    failure: link.failure,
    waiting: link.is_active ? 0 : link.steps.length,
    maySwitch: link.is_active || (link.checked_at !== null && link.failure === null),
    lines,
    lost: link.differences.flatMap((difference) => (difference.kind === 'lost_row' ? [difference.found] : [])),
    mayDismissLost: link.is_active && link.failure === null,
    freeNames: link.names.filter((name) => !taken.has(name)),
  }
}

export interface CompanySheet {
  /** NULL: no sheet is offered here, or the reader is not an administrator. There is then nothing of it to show. */
  readonly page: Loaded<SheetPage | null>
  readonly isPending: boolean
  readonly link: () => Promise<Result<unknown>>
  readonly setActive: (isActive: boolean) => Promise<Result<unknown>>
  /** Whom a soldier is there; NULL for nobody. */
  readonly match: (soldierId: SoldierId, name: string | null) => Promise<Result<unknown>>
  /** Writes what the app says over what was changed by hand. */
  readonly overrule: (soldierId: SoldierId) => Promise<Result<unknown>>
  /** The rows that others lost were seen to. */
  readonly dismissLost: () => Promise<Result<unknown>>
}

export function useCompanySheet(): CompanySheet {
  const { data } = usePorts()
  const overview: Loaded<SheetOverview | null> = loaded(
    useQuery({
      queryKey: QUERY_KEYS.companySheet,
      queryFn: () => unwrap(data.repositories.sheet.overview()),
      // A run that stopped says nothing, so an open screen asks by itself: silence is what it must not show as equal.
      refetchInterval: (query) => (query.state.data == null ? false : COMPANY_SHEET.askAgainMs),
    }),
  )
  const soldiers = useSoldiers()
  const page = useMemo((): Loaded<SheetPage | null> => {
    if (overview.status !== 'ready') return overview
    if (overview.value === null) return { status: 'ready', value: null }
    return soldiers.status === 'ready' ? { status: 'ready', value: sheetPageOf(overview.value, soldiers.value) } : soldiers
  }, [overview, soldiers])
  const keys = [QUERY_KEYS.companySheet]
  const linking = useCommand(keys, data.commands.sheet.link)
  const switching = useCommand(keys, data.commands.sheet.setActive)
  const matching = useCommand(keys, data.commands.sheet.match)
  const overruling = useCommand(keys, data.commands.sheet.overrule)
  return {
    page,
    isPending: [linking, switching, matching, overruling].some((command) => command.isPending),
    link: () => linking.run({ id: SheetLinkId.parse(crypto.randomUUID()) }),
    setActive: (is_active) => switching.run({ is_active }),
    match: (soldier_id, sheet_name) => matching.run({ soldier_id, sheet_name }),
    overrule: (soldier_id) => overruling.run({ soldier_id }),
    dismissLost: () => switching.run({ is_active: true }),
  }
}
