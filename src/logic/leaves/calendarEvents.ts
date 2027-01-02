import type { CalendarDate, Leave, LeaveStatus, LeaveType, LeaveTypeGroup } from '@contracts'
import { isRotationLeaveType, waitsForAnswer } from '@domain'

// What a calendar writes in its days (D-536): the leaves of one soldier or of many, each a request or a turn at home. A
// request is written in the cells of the month and listed on its days, whatever became of it; a turn is the regular state,
// which the days themselves tell, so it is only listed, and last. Pure.

export interface CalendarEvent {
  readonly leave: Leave
  /** NULL when the reader may not read the type. */
  readonly type: LeaveType | null
  /** Asked for, or still waiting for an answer; false for a turn at home. */
  readonly request: boolean
}

function byStart(a: CalendarEvent, b: CalendarEvent): number {
  return a.leave.start_date.localeCompare(b.leave.start_date) || b.leave.end_date.localeCompare(a.leave.end_date) || a.leave.id.localeCompare(b.leave.id)
}

/** The leaves that are still something: a cancelled one is no longer asked for. */
export function calendarEvents(leaves: readonly Leave[], types: readonly LeaveType[], groups: readonly LeaveTypeGroup[]): CalendarEvent[] {
  const typeById = new Map(types.map((type) => [type.id, type]))
  return leaves
    .filter((leave) => leave.status !== 'cancelled')
    .map((leave) => {
      const type = typeById.get(leave.leave_type_id) ?? null
      return { leave, type, request: leave.status !== 'approved' || !isRotationLeaveType(type ?? undefined, groups) }
    })
    .toSorted(byStart)
}

function covers(event: CalendarEvent, day: CalendarDate): boolean {
  return event.leave.start_date <= day && event.leave.end_date >= day
}

const PLACE: Readonly<Record<LeaveStatus, number>> = { pending: 0, approved: 1, rejected: 2, cancelled: 3 }

const placeOf = ({ leave }: CalendarEvent) => (waitsForAnswer(leave) ? PLACE.pending : PLACE[leave.status])

/** A day's events, in the order they ask for its reader: what waits, what was approved, what was declined; a turn last. */
export function eventsOnDay(events: readonly CalendarEvent[], day: CalendarDate): CalendarEvent[] {
  return events
    .filter((event) => covers(event, day))
    .toSorted((a, b) => Number(b.request) - Number(a.request) || placeOf(a) - placeOf(b) || byStart(a, b))
}

/** A request over the days of one week, and the line it takes there. */
export interface EventLane {
  readonly event: CalendarEvent
  /** The places in the week of its first and last day. */
  readonly first: number
  readonly last: number
  readonly lane: number
  /** It began before the week, or goes on after it. */
  readonly before: boolean
  readonly after: boolean
}

/** What a week of the month writes in its cells. `declined`: whether a request that was refused stays written there. */
export function eventLanes(events: readonly CalendarEvent[], week: readonly CalendarDate[], { declined = true }: { readonly declined?: boolean } = {}): EventLane[] {
  const [start] = week
  const end = week.at(-1)
  if (start === undefined || end === undefined) return []
  const lanes: EventLane[] = []
  for (const event of events) {
    const { start_date: from, end_date: to, status } = event.leave
    if (!event.request || from > end || to < start || (status === 'rejected' && !declined)) continue
    const first = week.findIndex((day) => day >= from)
    const last = week.findLastIndex((day) => day <= to)
    let lane = 0
    while (lanes.some((held) => held.lane === lane && held.first <= last && held.last >= first)) lane += 1
    lanes.push({ event, first, last, lane, before: from < start, after: to > end })
  }
  return lanes
}

/** How many of a day's requests have no line of their own, when `lines` fit in its cell. */
export function eventsBeyond(lanes: readonly EventLane[], day: number, lines: number): number {
  return lanes.filter((held) => held.lane >= lines && held.first <= day && held.last >= day).length
}
