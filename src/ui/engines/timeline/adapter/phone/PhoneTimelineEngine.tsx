import { BOARD } from '@config'
import type { CalendarDate } from '@contracts'
import { datePressed, dayInSight, daysInSight, jumpLead, leadHolding, middleDay, openingDay, reachFor, reachWindow, useBoardDay, useBoardJump, useBoardMark, useOnDay, useRowSize, type Reach } from '@logic'
import { t } from '@i18n'
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { BoardEngine, type BoardFrame } from '../../../../board/BoardEngine'
import { MonthJump } from '../../../../board/MonthJump'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { useIsSideways } from '../../../../patterns/media'
import { useFocusMode } from '../../../../shell/focusMode'
import { useScreens } from '../../../../shell/screens/screens'
import { useSideBoard, useSideRail } from '../../../../shell/screens/sideBoard'
import { monthTitle, rangeWords } from '../../../../board/title'
import { PhoneTimeline } from './PhoneTimeline'
import { DayUnder } from './DayUnder'
import { DayPills } from './DayPills'
import { SHARE } from './SplitHandle'
import { TimelineChoices } from './TimelineChoices'
import type { Sight, SightHandle } from './sight'

// The timeline of a phone in its frame (D-511): it opens on the week of the board's day, reads more days on either side
// before an end comes near, and leaves the board's day on what it shows, so another view opens there.

/** As many days as it opens on are also the most, upright and on its side (D-539). */
const COUNTS = {
  upright: { fewest: BOARD.phone.closestDays, most: BOARD.phone.days },
  sideways: { fewest: BOARD.phone.closestDays, most: BOARD.phone.sidewaysDays },
} as const

interface OnDayTimelineProps extends Omit<ComponentProps<typeof PhoneTimeline>, 'shown' | 'empty' | 'under'> {
  readonly frame: BoardFrame
  readonly beside: HTMLElement | null
  readonly today: CalendarDate
  /** The marked day is open with the board (D-564). */
  readonly opened: boolean
  readonly side: boolean
  /** How much of the screen the day takes, in percent (D-596). */
  readonly share: number
  readonly onShare: (share: number) => void
  readonly onDayBeside: (day: CalendarDate) => void
  readonly onClose: () => void
  readonly bindClose: (close: (() => void) | null) => void
}

/** The timeline and, while a day is marked, who is present on it and who is away, beside "today" in the head (D-515), and the day itself once it is asked for. */
function OnDayTimeline({ frame, beside, today, opened, side, share, onShare, onDayBeside, onClose, bindClose, ...timeline }: OnDayTimelineProps) {
  const { mark, show } = useBoardMark()
  const onDay = useOnDay(frame.model, mark?.day, mark?.only)
  const root = useRef<HTMLDivElement>(null)
  const shared: CSSProperties & Record<typeof SHARE, number> = { [SHARE]: share }
  return (
    <div ref={root} style={shared} className="relative flex h-full overflow-clip">
      <div className="board-beside h-full min-w-none flex-1">
        <PhoneTimeline
          {...timeline}
          frame={frame}
          under={opened && !side}
          shown={onDay?.items ?? frame.model.items}
          empty={
            <p role="status" className="text-body text-text-muted">
              {t(mark?.only === 'away' ? 'timeline.everyonePresent' : 'timeline.nobodyPresent')}
            </p>
          }
        />
      </div>
      {onDay === null || beside === null ? null : createPortal(<DayPills counts={onDay.counts} only={mark?.only} onShow={show} />, beside)}
      {opened && mark?.day !== undefined ? <DayUnder frame={frame} day={mark.day} today={today} beside={side} root={root} share={share} onShare={onShare} onDay={onDayBeside} onClose={onClose} bindClose={bindClose} /> : null}
    </div>
  )
}

export function PhoneTimelineEngine({ today }: { readonly today: CalendarDate }) {
  const { day, select } = useBoardDay()
  const { mark, toggle } = useBoardMark()
  const { size, set: setSize } = useRowSize()
  const focusMode = useFocusMode()
  const sought = useBoardJump()
  const [opening] = useState(() => (sought === null ? openingDay(day ?? today) : jumpLead(sought, BOARD.phone.days)))
  // Upright and on its side the phone keeps a number of days of its own, so turning it and back changes nothing.
  const sideways = useIsSideways()
  const paired = useScreens() !== null
  const side = useSideBoard()
  const rail = useSideRail()
  // In the two screens it opens on its side with the same days, each wider (D-565).
  const [asked, setAsked] = useState<{ readonly upright: number; readonly sideways: number }>({ upright: BOARD.phone.days, sideways: paired ? BOARD.phone.days : BOARD.phone.sidewaysDays })
  const setWanted = useCallback(
    (count: number) => {
      setAsked((held) => (sideways ? { ...held, sideways: count } : { ...held, upright: count }))
    },
    [sideways],
  )
  const turned = side ? 'sideways' : 'upright'
  const [shares, setShares] = useState<Readonly<Record<'upright' | 'sideways', number>>>({ upright: BOARD.phone.split.upright.opens, sideways: BOARD.phone.split.sideways.opens })
  const onShare = useCallback(
    (share: number) => {
      setShares((held) => ({ ...held, [turned]: share }))
    },
    [turned],
  )
  const [sight, setSight] = useState<Sight>(() => ({ lead: opening, count: BOARD.phone.days }))
  const [rest, setRest] = useState(sight)
  const [reach, setReach] = useState<Reach>(() => reachFor(null, opening, BOARD.phone.days))
  const handle = useRef<SightHandle | null>(null)
  const [beside, setBeside] = useState<HTMLElement | null>(null)
  const window = useMemo(() => reachWindow(reach, today), [reach, today])
  const month = middleDay(sight.lead, sight.count)

  const marked = mark?.day
  const [raised, setRaised] = useState(false)
  const opened = paired && raised && marked !== undefined
  const closing = useRef<(() => void) | null>(null)
  const bindClose = useCallback((close: (() => void) | null) => {
    closing.current = close
  }, [])
  const onDate = useCallback(
    (pressed: CalendarDate) => {
      const { toggles, open } = datePressed(pressed, marked, opened)
      if (opened && !open && closing.current !== null) {
        closing.current()
        return
      }
      if (toggles) toggle({ day: pressed })
      setRaised(open)
    },
    [marked, opened, toggle],
  )
  // A day that closes is let go of, as the calendar's is (D-538).
  const onClose = useCallback(() => {
    setRaised(false)
    if (marked !== undefined) toggle({ day: marked })
  }, [marked, toggle])
  const onRest = useCallback(
    (rested: Sight) => {
      setSight(rested)
      setRest(rested)
      setReach((held) => reachFor(held, rested.lead, rested.count))
      const left = dayInSight(rested.lead, rested.count, today, marked)
      if (left !== (day ?? today)) select(left)
    },
    [select, marked, day, today],
  )
  const leadWith = useCallback((lead: CalendarDate, smoothly: boolean) => {
    setReach((held) => (lead >= held.from && lead <= held.to ? held : reachFor(null, lead, BOARD.phone.days)))
    handle.current?.go(lead, smoothly)
  }, [])
  const go = useCallback(
    (to: CalendarDate, smoothly: boolean) => {
      leadWith(openingDay(to), smoothly)
    },
    [leadWith],
  )
  const bind = useCallback((bound: SightHandle | null) => {
    handle.current = bound
  }, [])
  // A day named from outside (a press on the tab, a link, the way back in the history) brings its week into sight; the
  // day this board leaves itself on is always in sight, so it moves nothing.
  const named = day ?? today
  const seen = useRef(sight)
  useEffect(() => {
    seen.current = sight
  }, [sight])
  useEffect(() => {
    const { lead, count } = seen.current
    if (dayInSight(lead, count, named, named) !== named) go(named, true)
  }, [named, go])

  // The mark goes with the day, and the board only as far as brings it into sight.
  const onDayBeside = useCallback(
    (to: CalendarDate) => {
      toggle({ day: to })
      const { lead, count } = seen.current
      const next = leadHolding(lead, count, to)
      if (next !== lead) leadWith(next, true)
    },
    [toggle, leadWith],
  )

  const jump = (small: boolean) => (
    <MonthJump
      month={month}
      today={today}
      // Upright it stands over the names instead, so the month is as high as in every other view (D-596).
      {...(small ? { note: rangeWords(sight.count) } : {})}
      small={small}
      onDay={(to) => {
        go(to, true)
        if (to !== marked) toggle({ day: to })
      }}
    />
  )
  return (
    <PhoneBoardScreen
      today={today}
      month={month}
      sight={daysInSight(sight.lead, sight.count)}
      corner
      title={jump(false)}
      onToday={() => {
        setRaised(false)
        if (marked !== undefined) toggle({ day: marked })
        go(today, true)
      }}
      bindBeside={setBeside}
      options={<TimelineChoices count={sight.count} onCount={setWanted} size={size} onSize={setSize} />}
    >
      <BoardEngine window={window} today={today} keepLast>
        {(frame) => (
          <OnDayTimeline
            frame={frame}
            beside={beside}
            size={size}
            wanted={sideways ? asked.sideways : asked.upright}
            counts={sideways ? COUNTS.sideways : COUNTS.upright}
            opening={opening}
            on={named}
            today={today}
            opened={opened}
            side={side}
            share={shares[turned]}
            onShare={onShare}
            onDayBeside={onDayBeside}
            onClose={onClose}
            bindClose={bindClose}
            onDate={paired ? onDate : undefined}
            corner={rail ? jump(true) : focusMode.on ? <span aria-hidden>{monthTitle(month, today)}</span> : <span className="self-end pb-sm text-small font-medium text-text-muted">{rangeWords(sight.count)}</span>}
            rest={rest}
            onSight={setSight}
            onRest={onRest}
            onCount={setWanted}
            bind={bind}
          />
        )}
      </BoardEngine>
    </PhoneBoardScreen>
  )
}
