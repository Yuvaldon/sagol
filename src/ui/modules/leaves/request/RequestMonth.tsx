import type { CalendarDate } from '@contracts'
import { allowsDay, daysFrom, monthSpan, monthsBetween, requestSpan, weeksOf, type DaySelection, type RequestDayPart, type RequestValues } from '@logic'
import { useMemo, useState } from 'react'
import { Month } from '../../../kit/Month'

// The month a request opens in its own place (D-544), for its days and for the day it comes back until. Every time it comes
// back is marked, quieter than the first.

export interface RequestMonthProps {
  readonly values: RequestValues
  readonly part: RequestDayPart
  /** The first day that may be chosen: today, or the first day of a leave that has begun. */
  readonly earliest: CalendarDate
  readonly today: CalendarDate
  /** Every time it is asked for, the first one first. */
  readonly times: readonly DaySelection[]
  readonly until: CalendarDate | null
  readonly onDay: (day: CalendarDate) => void
}

export function RequestMonth({ values, part, earliest, today, times, until, onDay }: RequestMonthProps) {
  const first = requestSpan(values)
  // The month in sight is that of the day being chosen: the end of the repetition has its own.
  const wanted = part === 'until' ? (until ?? first.end) : first.start
  const [shown, setShown] = useState(() => ({ part, offset: monthsBetween(today, wanted) }))
  if (shown.part !== part && (shown.part === 'until' || part === 'until')) setShown({ part, offset: monthsBetween(today, wanted) })
  const { offset } = shown
  const span = useMemo(() => monthSpan(today, offset), [today, offset])
  const weeks = useMemo(() => weeksOf(daysFrom(span.first, span.days).map((date) => ({ date }))), [span])
  const move = (step: number) => {
    setShown({ part, offset: offset + step })
  }
  return (
    <Month
      month={span.first}
      weeks={weeks}
      today={today}
      previousKey="today.previousMonth"
      nextKey="today.nextMonth"
      onPrevious={
        offset <= monthsBetween(today, earliest)
          ? null
          : () => {
              move(-1)
            }
      }
      onNext={() => {
        move(1)
      }}
      select={{
        covers: (day) => day === first.start || day === first.end,
        allows: (day) => allowsDay(values, part, day, earliest),
        onDay,
        ranges: times.map((time, index) => ({ ...time, follows: index > 0 })),
        limit: values.repeats ? until : null,
      }}
    />
  )
}
