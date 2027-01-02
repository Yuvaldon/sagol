import type { ReactNode } from 'react'
import type { SideRoom } from '../../../../patterns/sideTrack'
import { MonthBeside, type MonthBesideProps } from './MonthBeside'
import type { MonthTurn } from './monthTurn'

export interface MonthAboveProps extends Pick<MonthBesideProps, 'events' | 'days' | 'nameOf' | 'declined' | 'today' | 'stand'> {
  readonly turn: MonthTurn
  readonly room: () => SideRoom
  readonly children: ReactNode
}

/** The month in sight on the days' track, with the one that comes in beside it. */
export function MonthAbove({ turn, room, children, stand, events, days, nameOf, declined, today }: MonthAboveProps) {
  const { bind, coming } = turn
  return (
    <div ref={bind} className="side-own side-track absolute inset-none">
      {children}
      {coming === null ? null : <MonthBeside events={events} days={days} nameOf={nameOf} declined={declined} today={today} step={coming.step} month={coming.month} chosen={coming.day} range={null} room={room()} stand={stand} />}
    </div>
  )
}
