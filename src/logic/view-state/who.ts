import type { BoardWho, ViewId } from '@config'
import type { FilterExpression, SoldierId } from '@contracts'
import { useCallback, useMemo } from 'react'
import { NO_LEAVE_CONDITIONS } from './conditions'
import { useViewFilter, type ReadRules } from './filter'
import { useLeaveConditions, useSortRules } from './board'
import { useChangeSearch, useWorkspaceSearch, type WorkspaceSearch } from './search'
import { leftJump } from './jump'
import type { BoardConditions } from '../board/hooks'

// Whose calendar shows (D-536): the reader's own, or everyone's; and, over everyone's, one soldier alone. Who reads nobody
// else has their own and no choice.

export interface Whose {
  readonly who: BoardWho
  /** The one soldier it is on, over every other condition. */
  readonly person: SoldierId | null
}

/** `commands`: whether the reader reads the leaves of anyone else. */
export function whoseCalendar(search: Pick<WorkspaceSearch, 'who' | 'person'>, commands: boolean): Whose {
  if (!commands) return { who: 'me', person: null }
  if (search.person !== undefined) return { who: 'all', person: search.person }
  return { who: search.who ?? 'all', person: null }
}

export interface BoardWhoState extends Whose {
  /** Whether there are two calendars to choose between. */
  readonly both: boolean
  choose(who: BoardWho): void
  /** Back to everyone, from one soldier. */
  leavePerson(): void
}

export function useBoardWho(commands: boolean): BoardWhoState {
  const search = useWorkspaceSearch()
  const change = useChangeSearch()
  const { who, person } = whoseCalendar(search, commands)
  const choose = useCallback(
    (next: BoardWho) => {
      change((current) => ({ ...leftJump(current), who: next === 'all' ? undefined : next, person: undefined }))
    },
    [change],
  )
  const leavePerson = useCallback(() => {
    change({ person: undefined })
  }, [change])
  return useMemo(() => ({ who, person, both: commands, choose, leavePerson }), [who, person, commands, choose, leavePerson])
}

/** Opens the calendar on one soldier, from their row among the people. */
export function useOpenPerson(): (person: SoldierId) => void {
  const change = useChangeSearch()
  return useCallback(
    (person) => {
      change((current) => ({ ...leftJump(current), tab: undefined, page: undefined, people: undefined, view: 'calendar', who: undefined, day: undefined, person }))
    },
    [change],
  )
}

/** What a view opened from anywhere asks of the address (D-566): the calendar stays whose it was, and the other views are everyone's. */
export function viewOpened(view: ViewId): Partial<WorkspaceSearch> {
  const board = { tab: undefined, page: undefined, people: undefined, view }
  return view === 'calendar' ? board : { ...board, who: undefined, person: undefined }
}

/** Opens a view of the board, from any screen. */
export function useOpenView(): (view: ViewId) => void {
  const change = useChangeSearch()
  return useCallback(
    (view) => {
      change(viewOpened(view))
    },
    [change],
  )
}

const ALONE: BoardConditions = { leaves: NO_LEAVE_CONDITIONS, sorts: [], grouping: { key: 'none' } }

export interface AskedOfBoard {
  readonly filter: FilterExpression | null
  readonly rules: ReadRules
  readonly conditions: BoardConditions
}

/** What the board is asked to show: its conditions, or one soldier alone, whom no condition hides. */
export function useAskedOfBoard(): AskedOfBoard {
  const { person, group: grouping, presence } = useWorkspaceSearch()
  const { filter, rules } = useViewFilter()
  const { conditions: leaves } = useLeaveConditions()
  const { rules: sorts } = useSortRules()
  return useMemo(
    () =>
      person === undefined
        ? { filter, rules, conditions: { leaves, sorts, grouping, presence } }
        : { filter: { where: { kind: 'soldier', soldier_ids: [person] } }, rules: { kind: 'other' }, conditions: ALONE },
    [person, filter, rules, leaves, sorts, grouping, presence],
  )
}
