import type { TabId, ViewId } from '@config'
import { useMemo } from 'react'
import { boardLeaves } from '../board/leaves'
import { useToday } from '../session/today'
import type { NewLeaveDraft } from '../view-state/draft'
import { markedLeaveDraft, useBoardMark } from '../view-state/mark'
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
