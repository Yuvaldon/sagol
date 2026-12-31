import type { SoldierId } from '@contracts'
import { useMemo } from 'react'
import type { Loaded } from '../queries/loaded'
import { NO_GROUPING } from '../view-state/grouping'
import type { PeopleView } from '../view-state/people'
import { usePeopleList, type PeopleItem, type PeopleRow } from './people'

const VIEW: PeopleView = { sort: 'rank', group: NO_GROUPING, inactive: false, days: false, tag: null, report: false }

/** Whom an administrator may look at the app as, of the listed soldiers (D-507): anyone but themself. */
export function viewAsChoices(items: readonly PeopleItem[], administratorId: SoldierId): PeopleRow[] {
  return items.filter((item): item is PeopleRow => item.kind === 'soldier' && item.soldier.id !== administratorId)
}

/** The choices by name: active soldiers, the senior first, so a commander and a soldier are both at hand. The data layer decides again. */
export function useViewAsChoices(administratorId: SoldierId, query: string): Loaded<readonly PeopleRow[]> {
  const list = usePeopleList(VIEW, query)
  return useMemo(
    () => (list.status === 'ready' ? { status: 'ready', value: viewAsChoices(list.value.items, administratorId) } : list),
    [list, administratorId],
  )
}
