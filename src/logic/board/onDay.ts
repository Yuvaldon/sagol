import type { CalendarDate, SoldierId } from '@contracts'
import { useMemo } from 'react'
import { useLeaves, useLeaveTypes } from '../leaves/hooks'
import type { DayPresence } from '../view-state/boardMark'
import type { BoardModel } from './hooks'
import { boardLeaves, type BoardLeave } from './leaves'
import type { BoardItem } from './rows'

// Who of the listed soldiers is present on one day, and who is away (D-515): by approved leaves alone, as "היום" and
// דוח 1 count (D-133), so a request that waits leaves its soldier present. Pure first, then the hook.

/** The soldiers an approved leave takes away on the day. */
export function awayOnDay(leaves: ReadonlyMap<SoldierId, readonly BoardLeave[]>, day: CalendarDate): ReadonlySet<SoldierId> {
  const takesAway = (leave: BoardLeave) => leave.status === 'approved' && leave.effect === 'unavailable' && leave.start_date <= day && leave.end_date >= day
  return new Set([...leaves].flatMap(([soldierId, own]) => (own.some(takesAway) ? [soldierId] : [])))
}

/** How many are present and how many are away: each listed soldier once, also one who stands in two groups. */
export function countOnDay(items: readonly BoardItem[], away: ReadonlySet<SoldierId>): Readonly<Record<DayPresence, number>> {
  const listed = new Set(items.flatMap((item) => (item.kind === 'soldier' ? [item.soldier.id] : [])))
  const gone = [...listed].filter((id) => away.has(id)).length
  return { present: listed.size - gone, away: gone }
}

/** The rows of `only` these, in their order, under the groups that still hold someone; every row where none is asked for. */
export function itemsOnDay(items: readonly BoardItem[], away: ReadonlySet<SoldierId>, only: DayPresence | undefined): readonly BoardItem[] {
  if (only === undefined) return items
  const shown: BoardItem[] = []
  let group: { readonly item: Extract<BoardItem, { kind: 'group' }>; readonly at: number } | null = null
  const close = () => {
    if (group === null) return
    const size = shown.length - group.at
    if (size > 0) shown.splice(group.at, 0, { ...group.item, size })
    group = null
  }
  for (const item of items) {
    if (item.kind === 'group') {
      close()
      group = { item, at: shown.length }
    } else if (away.has(item.soldier.id) === (only === 'away')) shown.push(item)
  }
  close()
  return shown
}

export interface OnDay {
  readonly counts: Readonly<Record<DayPresence, number>>
  readonly items: readonly BoardItem[]
}

/**
 * The board's rows on a marked day: the two counts, and the rows of who was asked for. The day's leaves are the board's
 * own while it holds the day, and read by themselves once it is scrolled far from it. NULL with no day, or until read.
 */
export function useOnDay(model: BoardModel, day: CalendarDate | undefined, only: DayPresence | undefined): OnDay | null {
  const held = day !== undefined && model.days.includes(day)
  const span = useMemo(() => (day === undefined ? null : { from: day, to: day }), [day])
  const leaves = useLeaves(span)
  const types = useLeaveTypes()
  const approved = useMemo(() => {
    if (held) return model.approved
    return leaves.status === 'ready' && types.status === 'ready' ? boardLeaves(leaves.value, types.value) : null
  }, [held, model.approved, leaves, types])
  return useMemo(() => {
    if (day === undefined || approved === null) return null
    const away = awayOnDay(approved, day)
    return { counts: countOnDay(model.items, away), items: itemsOnDay(model.items, away, only) }
  }, [day, approved, model.items, only])
}
