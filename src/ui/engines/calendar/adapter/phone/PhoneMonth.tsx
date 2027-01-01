import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { fullName, moreOn, weekLanes, type BoardPerson, type WeekLane } from '@logic'
import { Clock, type LucideIcon } from 'lucide-react'
import { memo, useMemo, type CSSProperties } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { typeName } from '../../../../board/labels'
import { formatDate } from '../../../../patterns/dates'
import { iconOf } from '../../../../theme/icons'
import { linesOf } from './place'

// The month of a phone's calendar (D-518): a day is a number with air around it, and under it who is away for a reason or
// asks to be, a name over the days it covers. An ordinary leave is the regular state and is not drawn.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const ICON = 12
const WORD = ' '
const SEPARATOR = ', '

type Line = CSSProperties & Record<'--line', number>
const lineOf = (line: number): Line => ({ '--line': line })

const EDGE_PX = 3
const share = (days: number, by: number) => `calc(${String((days * 100) / 7)}% + ${String(by)}px)`

/** A clock until the leave is approved, then its type's icon, if it has one. */
function signOf({ entry }: WeekLane): LucideIcon | null {
  return entry.leave.status === 'pending' ? Clock : iconOf(entry.leave.type?.icon_key ?? null)
}

/** A leave over its days of one week. It goes to the week's edge where it goes on past it. */
function Pill({ held, Icon }: { readonly held: WeekLane; readonly Icon: LucideIcon | null }) {
  const { leave, soldier } = held.entry
  const waits = leave.status === 'pending'
  const start = held.before ? 0 : EDGE_PX
  const end = held.after ? 0 : EDGE_PX
  return (
    <span
      aria-hidden
      className={`cal-pill pointer-events-none absolute flex items-center gap-2xs overflow-hidden px-xs text-caption font-semibold whitespace-nowrap ${
        waits ? 'bg-board-asked text-on-board-asked' : 'bg-board-approved text-on-board-approved'
      } ${held.before ? '' : 'rounded-s-full'} ${held.after ? '' : 'rounded-e-full'}`}
      style={{ ...lineOf(held.lane), insetInlineStart: share(held.first, start), width: share(held.last - held.first + 1, -start - end) }}
    >
      {Icon === null ? null : <Icon size={ICON} strokeWidth={2.2} className="cal-words shrink-0" />}
      <span className="cal-words">{soldier.nickname ?? soldier.first_name}</span>
    </span>
  )
}

function cellName(day: CalendarDate, today: CalendarDate, held: readonly WeekLane[]): string {
  return [
    formatDate(day, 'full'),
    ...(day === today ? [t('board.todayTag')] : []),
    ...held.map(({ entry }) => [fullName(entry.soldier), entry.leave.status === 'pending' ? t('board.waits') : typeName(entry.leave)].join(WORD)),
  ].join(SEPARATOR)
}

interface WeekProps {
  readonly people: readonly BoardPerson[]
  readonly week: readonly CalendarDate[]
  readonly month: CalendarDate
  readonly today: CalendarDate
  readonly chosen: CalendarDate | null
  readonly weekPx: number
  readonly onDay: (day: CalendarDate) => void
}

const Week = memo(function Week({ people, week, month, today, chosen, weekPx, onDay }: WeekProps) {
  const lanes = useMemo(() => weekLanes(people, week), [people, week])
  const lines = linesOf(weekPx, Math.max(0, ...lanes.map((held) => held.lane + 1)))
  return (
    <div className="cal-week relative grid grid-cols-7">
      {week.map((day, index) => {
        const more = moreOn(lanes, index, lines)
        const look =
          day === today
            ? 'bg-action-solid font-bold text-on-action'
            : day.slice(0, 7) !== month.slice(0, 7)
              ? 'text-text-faint'
              : day < today
                ? 'font-medium text-text-muted'
                : 'font-semibold'
        return (
          <AriaButton
            key={day}
            data-day={day}
            aria-pressed={day === chosen}
            onPress={() => {
              onDay(day)
            }}
            className={`group relative flex min-w-none cursor-pointer flex-col items-center ${FOCUS}`}
          >
            <span className="sr-only">{cellName(day, today, lanes.filter((held) => held.first <= index && held.last >= index))}</span>
            <span aria-hidden className={`absolute inset-x-2xs inset-y-hairline rounded-control ${day === chosen ? 'cal-chosen' : ''}`} />
            <span
              aria-hidden
              className={`cal-number relative inline-flex size-badge items-center justify-center rounded-full text-body tabular-nums ${look} ${day === today ? '' : 'group-data-pressed:bg-board-away'}`}
            >
              {formatDate(day, 'day')}
            </span>
            {more === 0 ? null : (
              <span aria-hidden className="cal-more cal-words absolute text-caption text-text-muted tabular-nums" style={lineOf(lines)}>
                {[t('board.morePrefix'), String(more)].join('')}
              </span>
            )}
          </AriaButton>
        )
      })}
      {lanes
        .filter((held) => held.lane < lines)
        .map((held) => (
          <Pill key={held.entry.leave.id} held={held} Icon={signOf(held)} />
        ))}
    </div>
  )
})

export function WeekdayLetters({ week }: { readonly week: readonly CalendarDate[] }) {
  return (
    <div className="grid h-control shrink-0 grid-cols-7 items-center px-cozy text-center text-caption text-text-muted">
      {week.map((day) => (
        <span key={day}>
          <span aria-hidden>{formatDate(day, 'weekdayNarrow')}</span>
          <span className="sr-only">{formatDate(day, 'weekdayLong')}</span>
        </span>
      ))}
    </div>
  )
}

export function PhoneMonth({ weeks, ...week }: Omit<WeekProps, 'week'> & { readonly weeks: readonly (readonly CalendarDate[])[] }) {
  return (
    <div role="group" aria-label={t('engines.calendarLabel')} className="cal-month mx-cozy overflow-hidden">
      <div className="cal-rise">
        {weeks.map((days) => (
          <Week key={days[0]} week={days} {...week} />
        ))}
      </div>
    </div>
  )
}
