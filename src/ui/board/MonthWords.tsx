import type { CalendarDate } from '@contracts'
import { formatDate } from '../patterns/dates'

/** The month as a board's title draws it: its name, and another year's under it, small, so the title keeps its width (D-536). */
export function MonthWords({ month, today }: { readonly month: CalendarDate; readonly today: CalendarDate }) {
  const [year] = month.split('-')
  return (
    <span aria-hidden className="flex min-w-none flex-col leading-tight">
      <span className="truncate">{formatDate(month, 'month')}</span>
      {month.slice(0, 4) === today.slice(0, 4) ? null : <span className="text-caption font-semibold tracking-normal text-text-muted tabular-nums">{year}</span>}
    </span>
  )
}
