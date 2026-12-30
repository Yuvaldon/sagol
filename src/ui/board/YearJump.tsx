import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { yearMonths } from '@logic'
import { useLayoutEffect, useRef } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { formatDate } from '../patterns/dates'

// The year of a phone's calendar and movements (D-518): twelve small months, to jump far by. A month is pressed whole;
// its days are only a picture. The years before and after are a scroll away.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'

export function YearJump({ month, today, onMonth }: { readonly month: CalendarDate; readonly today: CalendarDate; readonly onMonth: (month: CalendarDate) => void }) {
  const current = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    current.current?.scrollIntoView({ block: 'start' })
  }, [])
  return (
    <div role="region" aria-label={t('board.jump')} tabIndex={0} className="enter-fade h-full overflow-y-auto overscroll-contain px-lg pb-page-end outline-focus -outline-offset-2 focus-visible:outline-2">
      {yearMonths(month).map(({ year, months }) => (
        <section key={year} ref={year === month.slice(0, 4) ? current : null}>
          <h3 className={`px-sm pt-sm pb-xs text-day font-bold tabular-nums ${year === today.slice(0, 4) ? '' : 'text-text-muted'}`}>{year}</h3>
          <div className="grid grid-cols-3 gap-xs">
            {months.map(({ first, lead, days }) => (
              <AriaButton
                key={first}
                onPress={() => {
                  onMonth(first)
                }}
                className={`flex cursor-pointer flex-col gap-xs rounded-control p-sm text-start data-pressed:bg-board-away ${FOCUS}`}
              >
                <span className="sr-only">{formatDate(first, 'monthYear')}</span>
                <span aria-hidden className={`text-body font-bold ${first.slice(0, 7) === today.slice(0, 7) ? 'text-action-solid' : ''}`}>
                  {formatDate(first, 'month')}
                </span>
                <span aria-hidden className="grid w-full grid-cols-7 text-center text-year text-text-muted tabular-nums">
                  {days.map((day, index) => (
                    <span
                      key={day}
                      className={day === today ? 'rounded-full bg-action-solid font-bold text-on-action' : ''}
                      {...(index === 0 ? { style: { gridColumnStart: lead + 1 } } : {})}
                    >
                      {index + 1}
                    </span>
                  ))}
                </span>
              </AriaButton>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
