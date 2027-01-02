import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { daysFrom, monthSpan, monthsBetween, weeksOf } from '@logic'
import { ChevronDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button as AriaButton, Dialog, DialogTrigger } from 'react-aria-components'
import { Month } from '../kit/Month'
import { Popover } from '../primitives/overlays'
import { useScreens } from '../shell/screens/screens'
import { MonthWords } from './MonthWords'
import { monthTitle } from './title'

// The month of the timeline (D-511, G8): large, alone at the head's start. A press opens a small calendar to jump to a
// day by, as every calendar on a phone does; it is also the way to another time with no gesture (D-458).

function Days({ month, today, onDay }: { readonly month: CalendarDate; readonly today: CalendarDate; readonly onDay: (day: CalendarDate) => void }) {
  const [offset, setOffset] = useState(() => monthsBetween(today, month))
  const span = useMemo(() => monthSpan(today, offset), [today, offset])
  const weeks = useMemo(() => weeksOf(daysFrom(span.first, span.days).map((date) => ({ date }))), [span])
  return (
    <Month
      month={span.first}
      weeks={weeks}
      today={today}
      previousKey="board.previousMonth"
      nextKey="board.nextMonth"
      onPrevious={() => {
        setOffset(offset - 1)
      }}
      onNext={() => {
        setOffset(offset + 1)
      }}
      select={{ covers: () => false, allows: () => true, onDay }}
    />
  )
}

export interface MonthJumpProps {
  readonly month: CalendarDate
  readonly today: CalendarDate
  /** A quiet word under the month, where the view has one: how many days it shows (D-563). */
  readonly note?: string
  /** In the names' corner, where the board is the whole screen (D-565). */
  readonly small?: boolean
  readonly onDay: (day: CalendarDate) => void
}

export function MonthJump({ month, today, note, small = false, onDay }: MonthJumpProps) {
  const [open, setOpen] = useState(false)
  const screens = useScreens()
  const title = monthTitle(month, today)
  return (
    <DialogTrigger isOpen={open} onOpenChange={setOpen}>
      <AriaButton
        aria-label={[title, ...(note === undefined ? [] : [note]), t('board.jump')].join(', ')}
        className={`inline-flex min-w-none cursor-pointer items-center gap-2xs font-extrabold tracking-tight outline-focus -outline-offset-2 data-focus-visible:outline-2 ${small ? 'press-room h-full text-heading' : 'h-tab rounded-full px-md text-month data-pressed:bg-inner'}`}
      >
        <MonthWords month={month} today={today} note={note} />
        {/* In the pilot's head the calendar's month and the gantt's look the same (D-536). */}
        {screens === null ? <ChevronDown aria-hidden size={18} strokeWidth={2.2} className={`shrink-0 text-text-muted transition-transform duration-ui ${open ? 'rotate-180' : ''}`} /> : null}
      </AriaButton>
      <Popover placement="bottom start" offset={4} className="glass-menu rounded-card p-md shadow-menu">
        <Dialog aria-label={t('board.jump')} className="outline-none">
          <Days
            month={month}
            today={today}
            onDay={(day) => {
              setOpen(false)
              onDay(day)
            }}
          />
        </Dialog>
      </Popover>
    </DialogTrigger>
  )
}
