import { FEATURE_IDS } from '@config'
import type { TagId } from '@contracts'
import { useCallback, useMemo } from 'react'
import { useFeature } from '../runtime/features'
import { NO_GROUPING, sameGrouping, type BoardGrouping } from './grouping'
import { PeopleOptions, type PeopleSort } from './peopleOptions'
import { useChangeSearch, useWorkspaceSearch } from './search'

// The options of the list of "חיילים" (D-482), in the URL like every view's (D-023): the order, the grouping, whether the
// inactive soldiers show, and whether each row shows its next days. Each holds only what differs from the default, so a
// plain list leaves the address bare.

export interface PeopleView {
  readonly sort: PeopleSort
  /** The grouping asked for; absent, the list's default for what it covers. */
  readonly group: BoardGrouping | undefined
  readonly inactive: boolean
  /** Whether each row shows its next days. */
  readonly days: boolean
  /** Only who holds this tag; NULL for everyone. */
  readonly tag: TagId | null
  /** Today's report stands in place of the list, which it sorts into who is present and who is not (D-536). */
  readonly report: boolean
}

/**
 * What the list starts as: by rank under its units, or, on the people's screen (D-536), one run by name, as a person looks
 * for one.
 */
const STARTS = {
  page: { sort: 'rank', group: undefined },
  screen: { sort: 'name', group: NO_GROUPING },
} as const

/** What of the list a person chooses, and may put back. */
export type PeopleOption = 'sort' | 'group' | 'inactive' | 'days' | 'tag'

export interface PeopleViewState extends PeopleView {
  /** Which options are other than what the list starts with (D-577). */
  readonly changed: ReadonlySet<PeopleOption>
  /** One option back to what the list starts with. */
  reset(option: PeopleOption): void
  /** Everything back to what the list starts with. */
  startOver(): void
  setSort(sort: PeopleSort): void
  setGroup(group: BoardGrouping): void
  setInactive(inactive: boolean): void
  setDays(days: boolean): void
  setTag(tag: TagId | null): void
  setReport(report: boolean): void
}

/** The list's options as the URL holds them, and their setters. */
export function usePeopleView(): PeopleViewState {
  const held = useWorkspaceSearch().people
  const change = useChangeSearch()
  const starts = useFeature(FEATURE_IDS.twoScreens) ? STARTS.screen : STARTS.page
  const write = useCallback(
    (next: Partial<PeopleOptions>) => {
      change((current) => {
        const merged: Record<string, unknown> = { ...current.people, ...next }
        const kept = Object.fromEntries(Object.entries(merged).filter(([, value]) => value !== undefined))
        return { people: Object.keys(kept).length === 0 ? undefined : PeopleOptions.parse(kept) }
      })
    },
    [change],
  )
  return useMemo(() => {
    const group = held?.group ?? starts.group ?? NO_GROUPING
    const sort = held?.sort ?? starts.sort
    const changed = new Set<PeopleOption>()
    if (sort !== starts.sort || held?.report === true) changed.add('sort')
    if (!sameGrouping(group, starts.group ?? NO_GROUPING)) changed.add('group')
    if (held?.inactive === true) changed.add('inactive')
    if (held?.days === false) changed.add('days')
    if (held?.tag !== undefined) changed.add('tag')
    return {
      changed,
      reset: (option: PeopleOption) => {
        // The report is the last of the orders (D-536).
        write(option === 'sort' ? { sort: undefined, report: undefined } : { [option]: undefined })
      },
      startOver: () => {
        change({ people: undefined })
      },
      sort: held?.sort ?? starts.sort,
      group: held?.group ?? starts.group,
      inactive: held?.inactive === true,
      days: held?.days !== false,
      tag: held?.tag ?? null,
      report: held?.report === true,
      setSort: (sort: PeopleSort) => {
        write({ sort: sort === starts.sort ? undefined : sort, report: undefined })
      },
      setGroup: (group: BoardGrouping) => {
        write({ group })
      },
      setInactive: (inactive: boolean) => {
        write({ inactive: inactive ? true : undefined })
      },
      setDays: (days: boolean) => {
        write({ days: days ? undefined : false })
      },
      setTag: (tag: TagId | null) => {
        write({ tag: tag ?? undefined })
      },
      setReport: (report: boolean) => {
        write({ report: report ? true : undefined })
      },
    }
  }, [held, write, change, starts])
}
