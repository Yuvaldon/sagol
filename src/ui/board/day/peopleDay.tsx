import type { CalendarDate, LeaveId } from '@contracts'
import { boardPeople, calendarEvents, useLeaveTypeGroups, useLeaveTypes, useMonthsLeaves, useRowActions, type CalendarEvent } from '@logic'
import { ClipboardList, List } from 'lucide-react'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { IconSwitch, type IconSwitchOption } from '../../kit/IconSwitch'
import type { BoardFrame } from '../BoardEngine'
import type { RowSource } from './DayGroups'
import { DayOfAll } from './DayOfAll'
import { ReportOfDay } from './ReportOfDay'

// Everyone's day on the board of the pilot's two screens (D-536): the requests on it and whose turn begins and ends, or the
// day's report. Under the calendar and under the timeline (D-564) it is the same day.

const NONE: readonly never[] = []
type Shows = 'events' | 'report'
const SHOWS: readonly IconSwitchOption<Shows>[] = [
  { id: 'events', labelKey: 'screens.events', Icon: List },
  { id: 'report', labelKey: 'screens.report', Icon: ClipboardList },
]

export interface PeopleDay {
  readonly events: readonly CalendarEvent[]
  /** A request by whose it is, in a cell of the month. */
  readonly nameOf: (event: CalendarEvent) => string
  /** What stands across from the day's name. */
  readonly aside: ReactNode
  /** The report is in sight, which asks for the whole screen (D-570). */
  readonly full: boolean
  readonly dayOf: (day: CalendarDate) => ReactNode
}

/** What the days of `month` hold for the people the board's own conditions leave in sight. */
export function usePeopleDay({ model, stored }: BoardFrame, month: CalendarDate, today: CalendarDate): PeopleDay {
  const people = useMemo(() => boardPeople(model), [model])
  const soldiers = useMemo(() => new Map(people.map(({ item }) => [item.soldier.id, item.soldier])), [people])
  const { leaves, read } = useMonthsLeaves(month, today)
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const events = useMemo(
    () =>
      types.status === 'ready' && groups.status === 'ready'
        ? calendarEvents(
            leaves.filter((leave) => soldiers.has(leave.soldier_id)),
            types.value,
            groups.value,
          )
        : NONE,
    [leaves, types, groups, soldiers],
  )
  const inSight = useMemo(() => {
    const all = new Map([...events.map((event) => event.leave), ...stored.values()].map((leave) => [leave.id, leave]))
    return [...all.values()]
  }, [events, stored])
  const actionsOf = useRowActions(inSight)
  const source = useMemo((): RowSource => ({ today, stored, actionsOf: (id: LeaveId) => actionsOf(id) }), [today, stored, actionsOf])
  const soldierOf = useCallback((event: CalendarEvent) => soldiers.get(event.leave.soldier_id) ?? null, [soldiers])
  const nameOf = useCallback(
    (event: CalendarEvent) => {
      const soldier = soldiers.get(event.leave.soldier_id)
      return soldier === undefined ? '' : (soldier.nickname ?? soldier.first_name)
    },
    [soldiers],
  )
  const [shows, setShows] = useState<Shows>('events')
  return {
    events,
    nameOf,
    aside: <IconSwitch<Shows> labelKey="screens.shows" options={SHOWS} value={shows} onChange={setShows} />,
    full: shows === 'report',
    dayOf: (day) => (shows === 'report' ? <ReportOfDay day={day} /> : <DayOfAll read={read} day={day} today={today} events={events} people={people} source={source} soldierOf={soldierOf} />),
  }
}
