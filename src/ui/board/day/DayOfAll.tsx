import type { CalendarDate, Soldier } from '@contracts'
import { dayTurns, eventsOnDay, type BoardPerson, type CalendarEvent } from '@logic'
import { useMemo } from 'react'
import { DayGroups, type RowSource } from './DayGroups'
import { NoEvents } from './EventDay'
import { EventRows } from './EventRows'

export interface DayOfAllProps {
  /** What the day holds is known: until then it says nothing, and not that it holds nothing. */
  readonly read: boolean
  readonly day: CalendarDate
  readonly today: CalendarDate
  readonly events: readonly CalendarEvent[]
  readonly people: readonly BoardPerson[]
  readonly source: RowSource
  readonly soldierOf: (event: CalendarEvent) => Soldier | null
}

/** Everyone's day: the requests on it, and under them whose turn begins and ends. */
export function DayOfAll({ read, day, today, events, people, source, soldierOf }: DayOfAllProps) {
  const requests = useMemo(() => eventsOnDay(events, day).filter((event) => event.request), [events, day])
  const turns = useMemo(() => dayTurns(people, day), [people, day])
  if (requests.length === 0 && turns.length === 0) return read ? <NoEvents /> : null
  return (
    <div className="flex flex-col gap-md">
      {requests.length === 0 ? null : <EventRows events={requests} today={today} actionsOf={source.actionsOf} soldierOf={soldierOf} />}
      {turns.length === 0 ? null : <DayGroups groups={turns} source={source} headingClass="sticky top-none z-2 bg-canvas" />}
    </div>
  )
}
