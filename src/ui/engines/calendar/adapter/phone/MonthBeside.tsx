import { steppedMonthDay } from '@logic'
import type { CSSProperties } from 'react'
import { useMonthLines, type CalendarProps } from './calendarParts'
import { EventMonth } from './EventMonth'
import type { SideRoom } from '../../../../patterns/sideTrack'
import { monthWeekPx, placed, placeVars } from './place'

const NOTHING_ON_PRESS = () => undefined

/** The month before or after, whole, as it comes in beside the one in sight (D-556). Seen only on its way: nothing in it is pressed or read. */
export function MonthBeside({ step, room, ...calendar }: CalendarProps & { readonly step: -1 | 1; readonly room: SideRoom }) {
  const { events, days, nameOf, declined, today } = calendar
  const month = steppedMonthDay(calendar.month, step, today)
  const frameOf = (weeks: number) => ({ ...room, weeks })
  const { weeks, lanes, roomy, lines } = useMonthLines({ events, days, declined, month }, (count) => monthWeekPx({ ...frameOf(count), writes: 'names' }))
  return (
    <div aria-hidden inert data-month-beside={step} className={`absolute inset-none ${step === 1 ? '-translate-x-full' : 'translate-x-full'}`} style={placeVars(placed(0, { ...frameOf(weeks.length), writes: roomy ? 'words' : 'names' }, 0)) as CSSProperties}>
      <EventMonth weeks={weeks} lanes={lanes} days={days} nameOf={nameOf} month={month} today={today} chosen={null} range={calendar.range} lines={lines} inWords={roomy} onDay={NOTHING_ON_PRESS} onHold={NOTHING_ON_PRESS} />
    </div>
  )
}
