import type { CalendarDate } from '@contracts'
import { useCallback } from 'react'
import type { BoardLeave } from '../board/leaves'
import { freeForLeave } from '../board/presence'
import type { BoardMark, DayPresence } from './boardMark'
import type { NewLeaveDraft } from './draft'
import { useChangeSearch, useWorkspaceSearch } from './search'

// The marks of a phone's timeline (D-511, G5): a press on a name marks its row, a press on a date marks its column, and
// a second press clears. A mark opens nothing; it only fills the form that "+" opens. It lives in the URL, as all view
// state does (D-023), and is kept by who the soldier is, so it follows them through a sort.

/** The marks after a press on a soldier or on a day. */
export function toggledMark(held: BoardMark | undefined, pressed: Pick<BoardMark, 'soldier_id'> | Pick<BoardMark, 'day'>): BoardMark | undefined {
  const next: BoardMark = { ...held }
  if ('soldier_id' in pressed) {
    if (held?.soldier_id === pressed.soldier_id) delete next.soldier_id
    else next.soldier_id = pressed.soldier_id
  }
  if ('day' in pressed) {
    if (held?.day === pressed.day) {
      delete next.day
      delete next.only
    } else next.day = pressed.day
  }
  return next.soldier_id === undefined && next.day === undefined ? undefined : next
}

/** The marks after a press on "present" or "away" of the marked day: only them, or everyone again. */
export function shownMark(held: BoardMark | undefined, pressed: DayPresence): BoardMark | undefined {
  if (held?.day === undefined) return held
  const { only, ...marks } = held
  return only === pressed ? marks : { ...marks, only: pressed }
}

/**
 * What the marks fill in a new leave: the soldier, and the day from today on, unless the soldier already has a leave
 * then. `leaves` are the marked soldier's around the day. NULL when they fill nothing.
 */
export function markedLeaveDraft(mark: BoardMark | undefined, today: CalendarDate, leaves: readonly BoardLeave[]): NewLeaveDraft | null {
  if (mark === undefined) return null
  const { soldier_id, day } = mark
  const free = day !== undefined && freeForLeave({ start_date: day, end_date: day }, soldier_id === undefined ? [] : leaves, today)
  if (soldier_id === undefined && !free) return null
  return { ...(soldier_id === undefined ? {} : { soldier_id }), ...(free ? { start_date: day, end_date: day } : {}) }
}

export interface BoardMarkState {
  readonly mark: BoardMark | undefined
  readonly toggle: (pressed: Pick<BoardMark, 'soldier_id'> | Pick<BoardMark, 'day'>) => void
  /** Shows only who is present, or away, on the marked day; again, everyone. */
  readonly show: (pressed: DayPresence) => void
}

export function useBoardMark(): BoardMarkState {
  const { mark } = useWorkspaceSearch()
  const change = useChangeSearch()
  const toggle = useCallback<BoardMarkState['toggle']>(
    (pressed) => {
      change((current) => ({ mark: toggledMark(current.mark, pressed) }))
    },
    [change],
  )
  const show = useCallback<BoardMarkState['show']>(
    (pressed) => {
      change((current) => ({ mark: shownMark(current.mark, pressed) }))
    },
    [change],
  )
  return { mark, toggle, show }
}
