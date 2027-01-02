import type { CalendarDate } from '@contracts'
import type { CSSProperties } from 'react'
import type { SideRoom } from '../../../../patterns/sideTrack'
import { useStandingMonth, type CalendarProps } from './calendarParts'
import { EventMonth } from './EventMonth'
import type { MonthStand } from './place'

const NOTHING_ON_PRESS = () => undefined

export interface MonthBesideProps extends Pick<CalendarProps, 'events' | 'days' | 'nameOf' | 'declined' | 'today' | 'range'> {
  readonly step: -1 | 1
  readonly month: CalendarDate
  /** The day chosen in it once it is in. */
  readonly chosen: CalendarDate | null
  readonly room: SideRoom
  /** How it will stand there. */
  readonly stand: MonthStand
}

/** A month whole, as it comes in beside the one in sight (D-556, D-591). Seen only on its way: nothing in it is pressed or read. */
export function MonthBeside({ step, room, stand, ...shown }: MonthBesideProps) {
  const { days, nameOf, month, today, chosen, range } = shown
  const { place, ...written } = useStandingMonth(shown, room, stand)
  return (
    <div aria-hidden inert data-month-beside={step} className={`absolute inset-none ${step === 1 ? '-translate-x-full' : 'translate-x-full'}`} style={place as CSSProperties}>
      <EventMonth {...written} days={days} nameOf={nameOf} month={month} today={today} chosen={chosen} range={range} onDay={NOTHING_ON_PRESS} onHold={NOTHING_ON_PRESS} />
    </div>
  )
}
