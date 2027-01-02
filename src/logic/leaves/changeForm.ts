import type { CalendarDate, Leave, LeaveType, LeaveTypeGroup } from '@contracts'
import { compareDates } from '@domain'
import { isRotationLeave } from './leaveTypes'
import { requestTypes, valuesOfLeave, type RequestValues } from './request'

// The one request form on a leave that exists (D-544): what it opens with and what of it may change. Pure.

export interface ChangeForm {
  readonly values: RequestValues
  /** A turn of the round changes only its days (D-481), and so does a change that is asked for (D-557). */
  readonly onlyDays: boolean
  readonly round: boolean
  /** What its type may become: what may be asked for, and its own, which it keeps whatever became of it (D-113). */
  readonly types: readonly LeaveType[]
  /** The first day that may be chosen: today, or its own first day once it has begun. */
  readonly earliest: CalendarDate
}

export function changeForm(
  leave: Leave,
  {
    asks,
    groups,
    types,
    today,
  }: {
    /** Asked of who approves, in place of saved: it opens on the days that were asked before. */
    readonly asks: boolean
    readonly groups: readonly LeaveTypeGroup[]
    /** Archived ones too. */
    readonly types: readonly LeaveType[]
    readonly today: CalendarDate
  },
): ChangeForm {
  const own = types.find((type) => type.id === leave.leave_type_id) ?? null
  const round = leave.batch_id !== null || isRotationLeave(own, groups)
  const onlyDays = round || asks
  const offered = requestTypes(groups, types)
  return {
    values: valuesOfLeave({ ...leave, ...(asks ? leave.asked_change : null) }),
    onlyDays,
    round,
    types: onlyDays ? [] : own === null || offered.some((type) => type.id === own.id) ? offered : [own, ...offered],
    earliest: compareDates(leave.start_date, today) < 0 ? leave.start_date : today,
  }
}
