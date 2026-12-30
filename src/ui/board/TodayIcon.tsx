import type { CalendarDate } from '@contracts'
import { formatDate } from '../patterns/dates'

/** The way back to today (D-511, G8): a calendar's page with today's date on it. */
export function TodayIcon({ today, size }: { readonly today: CalendarDate; readonly size: number }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4.5" width="18" height="17" rx="4.5" />
      <path d="M8 2.5v4M16 2.5v4" />
      <text x="12" y="17.4" textAnchor="middle" fill="currentColor" stroke="none" className="font-sans font-extrabold" fontSize={9}>
        {formatDate(today, 'day')}
      </text>
    </svg>
  )
}
