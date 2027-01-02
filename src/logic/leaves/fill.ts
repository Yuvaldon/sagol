import type { TabId, ViewId } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { useMemo } from 'react'
import { boardLeaves } from '../board/leaves'
import { useToday } from '../session/today'
import type { NewLeaveDraft } from '../view-state/draft'
import { markedLeaveDraft, useBoardMark } from '../view-state/mark'
import { askedDays } from '../view-state/markedDays'
import { useLeaves, useLeaveTypes } from './hooks'

// What "+" fills in a new leave from where it is pressed (D-511, S4): the soldier and the day marked on the timeline,
// while the timeline is what is in sight. A mark left behind on another screen fills nothing there.

export function marksInSight(tab: TabId, view: ViewId): boolean {
  return tab === 'board' && view === 'timeline'
}

/** The draft "+" opens the form with; NULL for an empty form. */
export function useNewLeaveFill(tab: TabId, view: ViewId): NewLeaveDraft | null {
  const { mark: held } = useBoardMark()
  const mark = marksInSight(tab, view) ? held : undefined
  const today = useToday()
  const day = mark?.day
  const soldier = mark?.soldier_id
  // Only the marked soldier's own leaves on the marked day can keep it out of the form.
  const span = useMemo(() => (day === undefined || soldier === undefined ? null : { from: day, to: day }), [day, soldier])
  const leaves = useLeaves(span)
  const types = useLeaveTypes()
  return useMemo(() => {
    if (today === null || mark === undefined) return null
    if (span === null || soldier === undefined) return markedLeaveDraft(mark, today, [])
    // Until they are read, the soldier alone fills the form.
    if (leaves.status !== 'ready' || types.status !== 'ready') return markedLeaveDraft({ soldier_id: soldier }, today, [])
    return markedLeaveDraft(mark, today, boardLeaves(leaves.value, types.value).get(soldier) ?? [])
  }, [span, leaves, types, soldier, mark, today])
}

/** What a new request starts with from the board in sight (D-536). */
export interface AskedHere {
  /** A soldier marked on the board (D-511), said by name. */
  readonly marked: SoldierId | undefined
  readonly days: { readonly start_date: CalendarDate; readonly end_date: CalendarDate }
  readonly draft: NewLeaveDraft
}

/**
 * The days and the soldier marked on the board, or the day chosen and whose calendar it is. A soldier marked with no day is
 * asked for on the day in sight, as anyone is; a marked day stays the day, whoever is away on it.
 */
export function askedHere({
  marked,
  markedDay,
  first,
  last,
  whose,
  today,
}: {
  readonly marked: NewLeaveDraft | null
  readonly markedDay: CalendarDate | undefined
  readonly first: CalendarDate | null
  readonly last: CalendarDate | null
  /** Whose calendar is in sight; NULL for everyone's. */
  readonly whose: SoldierId | null
  readonly today: CalendarDate
}): AskedHere {
  const days =
    marked?.start_date !== undefined && marked.end_date !== undefined
      ? { start_date: marked.start_date, end_date: marked.end_date }
      : askedDays(first ?? markedDay ?? null, last, today)
  return { marked: marked?.soldier_id, days, draft: { ...(whose === null ? {} : { soldier_id: whose }), ...marked, ...days } }
}
