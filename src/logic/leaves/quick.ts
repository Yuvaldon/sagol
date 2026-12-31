import type { AvailabilityRuleId, CalendarDate, Leave, LeaveType, LeaveTypeGroup, LeaveTypeId, Result } from '@contracts'
import { AvailabilityEffect } from '@contracts'
import { addDays, compareDates } from '@domain'
import { useCallback, useMemo } from 'react'
import { useSoldiers } from '../roster/hooks'
import { useMyPreferences } from '../session/preferences'
import { useToday } from '../session/today'
import type { DaySelection } from './calendar'
import { useCreateLeaves, useLeaveCreation, useLeaveTypeGroups, useLeaveTypes } from './hooks'
import { isRotationLeave, orderedLeaveTypes } from './leaveTypes'
import { useRequestRotation } from './rotation'
import { leaveSheetIssues, newLeaveSheetValues, type LeaveSheetValues } from './sheet'
import { useActor } from './workflowHooks'

// A request written on the calendar itself (D-536): its reason, its days and its type, for the reader alone. It is the
// request sheet of one row (D-275), judged and sent as the sheet is, so nothing is asked of it that the form would not ask.

/** What may be asked for in a line: a live type that takes its soldier away, and is no turn at home. In the form's order. */
export function quickTypes(groups: readonly LeaveTypeGroup[], types: readonly LeaveType[]): LeaveType[] {
  return orderedLeaveTypes(groups, types).filter((type) => type.availability_effect === AvailabilityEffect.enum.unavailable && !isRotationLeave(type, groups))
}

/** The day a request is written for: the chosen one, and today when none is chosen or the chosen one has passed. */
export function askedDay(chosen: CalendarDate | null, today: CalendarDate): CalendarDate {
  return chosen === null || compareDates(chosen, today) < 0 ? today : chosen
}

/** The days it starts with: the chosen day. */
export function spanFrom(day: CalendarDate): DaySelection {
  return { start: day, end: day }
}

/** A day more, or a day less, at its end; one day at least. */
export function steppedSpan(span: DaySelection, step: -1 | 1): DaySelection {
  const end = addDays(span.end, step)
  return compareDates(end, span.start) < 0 ? span : { start: span.start, end }
}

export interface QuickValues {
  readonly days: DaySelection
  readonly reason: string
  readonly typeId: LeaveTypeId
}

export interface QuickRequest {
  /** What may be asked for; the first is chosen until another is. */
  readonly types: readonly LeaveType[]
  /** Whether it can be sent as it stands: a type that asks why is not sent with no reason. */
  readonly ready: (values: QuickValues) => boolean
  readonly run: (values: QuickValues, acknowledged: readonly AvailabilityRuleId[]) => Promise<Result<Leave[]>>
  readonly isPending: boolean
}

const NONE: readonly never[] = []

/** The request the reader writes for themself; NULL while what it needs is read, and for who may not ask. */
export function useQuickRequest(): QuickRequest | null {
  const actor = useActor()
  const today = useToday()
  const soldiers = useSoldiers()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const preferences = useMyPreferences()
  const creation = useLeaveCreation(soldiers.status === 'ready' ? soldiers.value : NONE)
  const rotationOf = useRequestRotation()
  const { run: create, isPending } = useCreateLeaves()
  const own = actor?.soldier_id ?? null
  const mayAsk = own !== null && creation.soldiers.some((soldier) => soldier.id === own)
  // "Approve now" is the reader's own default, and only for who may approve themself (D-121).
  const approves = own !== null && preferences.status === 'ready' && preferences.value.create_leaves_as_approved && creation.canApprove(own)
  const offered = useMemo(() => (types.status === 'ready' && groups.status === 'ready' ? quickTypes(groups.value, types.value) : NONE), [types, groups])
  const sheetOf = useCallback(
    ({ days, reason, typeId }: QuickValues): LeaveSheetValues | null => {
      if (today === null || own === null) return null
      const sheet = newLeaveSheetValues(today, approves, { soldier_id: own, start_date: days.start, end_date: days.end })
      return { ...sheet, rows: sheet.rows.map((row) => ({ ...row, leave_type_id: typeId, reason })) }
    },
    [today, own, approves],
  )
  const ready = useCallback(
    (values: QuickValues) => {
      const sheet = sheetOf(values)
      return sheet !== null && leaveSheetIssues(sheet, (id) => offered.find((type) => type.id === id) ?? null, rotationOf).length === 0
    },
    [sheetOf, offered, rotationOf],
  )
  const run = useCallback(
    async (values: QuickValues, acknowledged: readonly AvailabilityRuleId[]): Promise<Result<Leave[]>> => {
      const sheet = sheetOf(values)
      if (sheet === null) return { ok: false, error: { code: 'internal' } }
      return create(sheet, rotationOf, acknowledged)
    },
    [sheetOf, create, rotationOf],
  )
  const settled = preferences.status === 'ready' && offered.length > 0
  return useMemo(() => (mayAsk && settled ? { types: offered, ready, run, isPending } : null), [mayAsk, settled, offered, ready, run, isPending])
}
