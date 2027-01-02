import type { CalendarDate } from '@contracts'
import { formatDate } from '../patterns/dates'

const SEPARATOR = ', '
const WORD = ' '

/** The month as a board's title draws it: its name, and under it, small, another year's (D-536) and what the view adds, so the title keeps its width. */
export function MonthWords({ month, today, note }: { readonly month: CalendarDate; readonly today: CalendarDate; readonly note?: string | undefined }) {
  const [year] = month.split('-')
  const under = [...(month.slice(0, 4) === today.slice(0, 4) ? [] : [year]), ...(note === undefined ? [] : [note])]
  return (
    <span aria-hidden className="flex min-w-none flex-col leading-tight">
      <span className="truncate">{formatDate(month, 'month')}</span>
      {/* The words as they are heard: a name's parts don't run into each other. */}
      {WORD}
      {under.length === 0 ? null : <span className="truncate text-caption font-semibold tracking-normal text-text-muted tabular-nums">{under.join(SEPARATOR)}</span>}
    </span>
  )
}
