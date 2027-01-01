import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { isWeekend, startsWeek } from '@logic'
import { memo } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { formatDate } from '../../../../patterns/dates'
import { DAY, NAMES } from './sight'

// The days of a phone's timeline (D-511, G4 and G5): the dates that stay above the rows, and what runs behind the rows.
// From the back: the weekend's light tint, the marked day, the lines (one between every two days, each week's a little
// stronger, and the same ones between the dates above, D-539), and today's thin line; the bars stand on all of them. A press on a date only marks its column.

const SEPARATOR = ' · '
const FIRST_OF_MONTH = '01'

function at(index: number) {
  return { insetInlineStart: `calc(var(${NAMES}) + var(${DAY}) * ${String(index)})`, width: `var(${DAY})` }
}

interface DaysProps {
  readonly days: readonly CalendarDate[]
  readonly today: CalendarDate
  readonly marked: CalendarDate | undefined
}

/** The thin line a day starts with, the same over the rows and between the dates. */
function DayLine({ day }: { readonly day: CalendarDate }) {
  return <span aria-hidden data-day-start={day} className={`pointer-events-none absolute inset-y-none start-none w-hairline bg-board-line ${startsWeek(day) ? '' : 'opacity-60'}`} />
}

/** The tints behind the rows, and the edges a scroll stops on. */
export const DayTints = memo(function DayTints({ days, marked }: Pick<DaysProps, 'days' | 'marked'>) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-none">
      {days.map((day, index) => (
        <span
          key={day}
          data-day-column={day}
          className={`absolute inset-y-none beside-names snap-start ${day === marked ? 'bg-board-mark' : isWeekend(day) ? 'bg-board-weekend' : ''}`}
          style={at(index)}
        />
      ))}
    </div>
  )
})

/** The lines between the days, and today's, over the tints and the marked row and under the bars. */
export const DayLines = memo(function DayLines({ days, today }: Pick<DaysProps, 'days' | 'today'>) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-none z-1">
      {days.map((day, index) => {
        return (
          <span key={day} className="absolute inset-y-none" style={at(index)}>
            {index === 0 ? null : <DayLine day={day} />}
            {day === today ? <span data-today-line className="absolute inset-y-none start-1/2 w-hairline bg-action-solid" /> : null}
          </span>
        )
      })}
    </div>
  )
})

/** The dates above the rows. */
export const DayHead = memo(function DayHead({ days, today, marked, onMark }: DaysProps & { readonly onMark: (day: CalendarDate) => void }) {
  return days.map((day, index) => {
    const isToday = day === today
    const isMarked = day === marked
    return (
      <AriaButton
        key={day}
        aria-pressed={isMarked}
        onPress={() => {
          onMark(day)
        }}
        className={`beside-names absolute inset-y-none flex cursor-pointer flex-col items-center justify-center text-caption leading-tight outline-focus -outline-offset-2 data-focus-visible:outline-2 ${isMarked ? 'rounded-t-chip bg-board-mark' : ''}`}
        style={at(index)}
      >
        {index === 0 ? null : <DayLine day={day} />}
        <span className="sr-only">{[formatDate(day, 'full'), ...(isToday ? [t('board.todayTag')] : [])].join(SEPARATOR)}</span>
        <span aria-hidden className="text-text-muted">
          {formatDate(day, 'weekdayNarrow')}
        </span>
        <span
          aria-hidden
          data-date
          className={`board-date inline-flex items-center justify-center rounded-full tabular-nums ${
            isToday ? 'bg-action-solid font-bold text-on-action' : day < today ? 'font-medium text-text-muted' : 'font-semibold text-text'
          }`}
        >
          {day.endsWith(FIRST_OF_MONTH) ? (
            <>
              {/* The month beside the first of it, where a day has the room. */}
              <span className="group-data-wide/board:hidden">{formatDate(day, 'day')}</span>
              <span className="hidden group-data-wide/board:inline">{formatDate(day, 'dayMonthDigits')}</span>
            </>
          ) : (
            formatDate(day, 'day')
          )}
        </span>
      </AriaButton>
    )
  })
})
