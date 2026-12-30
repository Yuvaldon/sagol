import type { CalendarDate, LeaveId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { mayMark, selectionCovers, type DaySelection, type MyRound, type RoundDay, type RoundDayKind, type RoundWeek } from '@logic'
import { Button as AriaButton } from 'react-aria-components'
import { daysSpanText, formatDate } from '../../patterns/dates'

// "הסבב שלי" as a calendar (D-533), in the language of the board: presence is filled, a request is a pale shape, dashed
// while it waits, and the days at home are left empty. No grid and no cells. Two weeks, or every month of the round, one
// under the other, with the page's own scroll.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const COMMA = ', '

const LOOKS: Readonly<Record<RoundDayKind, string>> = {
  present: 'round-run bg-board-present text-on-board-present',
  home: '',
  away: 'round-run bg-board-away',
  waiting: 'round-run round-edge bg-board-away',
  outside: 'text-text-faint',
}

const KIND_KEYS: Readonly<Record<RoundDayKind, I18nKey>> = {
  present: 'me.dayKinds.present',
  home: 'me.dayKinds.home',
  away: 'me.dayKinds.away',
  waiting: 'me.dayKinds.waiting',
  outside: 'me.dayKinds.outside',
}

export interface RoundCalendarProps {
  readonly round: MyRound
  /** Every month of the round, or only the weeks near today. */
  readonly whole: boolean
  readonly today: CalendarDate
  readonly marked: DaySelection | null
  /** A press on a day that may be asked for; NULL for who may not ask now. */
  readonly onMark: ((day: CalendarDate) => void) | null
  /** A press on a leave that is there. */
  readonly onLeave: (id: LeaveId) => void
}

type WeeksProps = Omit<RoundCalendarProps, 'round' | 'whole'> & { readonly weeks: readonly RoundWeek[] }

function Day({ day, today, marked, onMark, onLeave }: Omit<WeeksProps, 'weeks'> & { readonly day: RoundDay }) {
  const chosen = selectionCovers(marked, day.date)
  const isToday = day.date === today
  const shape = chosen
    ? { look: 'round-run round-edge round-marked bg-surface text-text', starts: marked?.start === day.date, ends: marked?.end === day.date }
    : { look: LOOKS[day.kind], starts: day.starts, ends: day.ends }
  const inner = (
    // A run is whole: each day reaches a hairline into the next, so no line shows between them.
    <span data-starts={shape.starts} data-ends={shape.ends} data-kind={day.kind} className={`flex h-bar flex-1 items-center justify-center ${shape.look} ${shape.ends ? '' : '-me-hairline'}`}>
      <span className={`inline-flex size-2xl items-center justify-center rounded-full text-body tabular-nums ${isToday ? 'font-bold outline-2 outline-text' : ''}`}>{formatDate(day.date, 'day')}</span>
    </span>
  )
  const name = [daysSpanText(day.date, day.date), t(KIND_KEYS[day.kind])].join(COMMA)
  const id = day.leave_id
  const press = id !== null ? () => { onLeave(id) } : onMark !== null && mayMark(day, today) ? () => { onMark(day.date) } : null
  if (press === null) {
    return (
      <div aria-current={isToday ? 'date' : undefined} className="flex h-touch items-center">
        <span className="sr-only">{name}</span>
        <span aria-hidden className="flex w-full">
          {inner}
        </span>
      </div>
    )
  }
  return (
    <AriaButton
      aria-label={name}
      aria-current={isToday ? 'date' : false}
      {...(id === null ? { 'aria-pressed': chosen } : {})}
      onPress={press}
      className={`flex h-touch w-full cursor-pointer items-center rounded-control ${FOCUS}`}
    >
      {inner}
    </AriaButton>
  )
}

function Weeks({ weeks, ...rest }: WeeksProps) {
  return (
    <div className="flex flex-col gap-2xs">
      {weeks.map((week) => (
        <div key={week.find((day) => day !== null)?.date} className="grid grid-cols-7">
          {week.map((day, index) => (day === null ? <span key={index} /> : <Day key={day.date} day={day} {...rest} />))}
        </div>
      ))}
    </div>
  )
}

/** The letters of the week, over the days. */
function Letters({ week }: { readonly week: RoundWeek }) {
  return (
    <div aria-hidden className="grid grid-cols-7 text-center text-small text-text-muted">
      {week.map((day) => (day === null ? null : <span key={day.date}>{formatDate(day.date, 'weekdayNarrow')}</span>))}
    </div>
  )
}

export function RoundCalendar({ round, whole, ...rest }: RoundCalendarProps) {
  const [week] = round.near
  if (week === undefined) return null
  const from = week[0]?.date
  const to = round.near.at(-1)?.at(-1)?.date
  // The months the near weeks are in, so a date alone is never a riddle.
  const names = [...new Set([from, to].flatMap((day) => (day === undefined ? [] : [formatDate(day, 'month')])))].join(' - ')
  return (
    <div className="flex flex-col gap-lg">
      {whole ? (
        round.months.map((month) => (
          <section key={month.first} aria-label={formatDate(month.first, 'monthYear')} className="flex flex-col gap-xs">
            <h3 className="text-body font-bold text-text-muted">{formatDate(month.first, 'month')}</h3>
            <Letters week={week} />
            <Weeks weeks={month.weeks} {...rest} />
          </section>
        ))
      ) : (
        <div className="flex flex-col gap-xs">
          <h3 className="text-body font-bold text-text-muted">{names}</h3>
          <Letters week={week} />
          <Weeks weeks={round.near} {...rest} />
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {rest.marked === null ? '' : [t('me.marked'), daysSpanText(rest.marked.start, rest.marked.end)].join(' ')}
      </p>
    </div>
  )
}
