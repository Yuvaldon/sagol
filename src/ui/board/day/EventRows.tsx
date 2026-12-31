import type { CalendarDate, LeaveId, Soldier } from '@contracts'
import { fullName, type CalendarEvent, type RowAction } from '@logic'
import { leaveDatesText } from '../../modules/leaves/leaveText'
import { iconOf } from '../../theme/icons'
import { eventText } from './eventText'
import { LeaveRow } from './LeaveRow'

// The events of a day (D-536): plain rows under one another, each with a stripe and a sign for where it stands. Over one
// soldier's calendar a row says what was asked for; over everyone's, who asks, and what for under the name.

export interface EventRowsProps {
  readonly events: readonly CalendarEvent[]
  readonly today: CalendarDate
  readonly actionsOf: (leaveId: LeaveId) => readonly RowAction[]
  /** Whose an event is, over everyone's calendar; NULL over one soldier's. */
  readonly soldierOf: ((event: CalendarEvent) => Soldier | null) | null
}

export function EventRows({ events, today, actionsOf, soldierOf }: EventRowsProps) {
  return (
    <ul className="flex flex-col divide-y divide-divider">
      {events.map((event) => {
        const { leave, type } = event
        const about = eventText(event)
        const soldier = soldierOf?.(event) ?? null
        return (
          <li key={leave.id}>
            <LeaveRow
              leave={leave}
              name={soldier === null ? about : fullName(soldier)}
              reason={soldier === null ? null : { Icon: iconOf(type?.icon_key ?? null), text: about }}
              note={leaveDatesText(leave)}
              today={today}
              actions={actionsOf(leave.id)}
              told={event.request ? 'request' : 'turn'}
            />
          </li>
        )
      })}
    </ul>
  )
}
