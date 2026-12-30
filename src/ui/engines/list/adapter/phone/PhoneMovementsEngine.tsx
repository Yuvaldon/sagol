import { MOTION } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { boardPeople, dayOfMonth, movementDays, movementsReach, reachWindow, useBoardDay, useOverlayLayer, useRowActions, widerReach, type MovementsOfDay, type Reach } from '@logic'
import { animate } from 'motion/react'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BoardEngine, type BoardFrame } from '../../../../board/BoardEngine'
import { DayGroups, type RowSource } from '../../../../board/day/DayGroups'
import { dayText } from '../../../../board/day/dayText'
import { RowListContext, useOpenRow, type OnRow } from '../../../../board/day/openRow'
import { fadeUnder, revealed } from '../../../../board/day/reveal'
import { useEscape } from '../../../../board/escape'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { YearJump } from '../../../../board/YearJump'
import { YearTitle } from '../../../../board/YearTitle'
import { reducedMotion } from '../../../../patterns/pointer'
import { useShellChrome } from '../../../../shell/chrome'
import { RequestsScope } from '../../../../shell/today/RequestsScope'

// The movements of a phone (D-519): day after day, only the days on which someone leaves, returns or asks to, and today
// always. The day and the group in sight stay above their rows, each in its own place. It opens on the board's day, reads
// more days as an end comes near, and leaves the board on the day it stands on.

const DAY = 'data-movements'
/** The day's line, under which a group's heading waits: the two heights the theme gives them. */
const LINES_PX = 72
/** What the floating bar keeps clear of a row that opens. */
const BAR_PX = 94
const NEAR_PX = 600
const EASE = [0.2, 0.8, 0.2, 1] as const

const Day = memo(function Day({ day, groups, source }: MovementsOfDay & { readonly source: RowSource }) {
  const { today } = source
  return (
    <li {...{ [DAY]: day }}>
      <h3 className={`sticky top-none z-3 flex h-bar items-center bg-canvas px-cozy text-day font-bold tabular-nums ${day === today ? 'text-action-solid' : day < today ? 'text-text-muted' : ''}`}>
        {dayText(day, today)}
      </h3>
      <div className="pb-lg">
        <DayGroups groups={groups} source={source} headingClass="sticky top-bar z-2 bg-canvas" />
      </div>
    </li>
  )
})

/** Asks the list to bring a day to its top: a counter, so the same day can be asked again. */
interface Jump {
  readonly day: CalendarDate
  readonly count: number
}

function Movements({ frame, today, jump, onDay, onNear }: { readonly frame: BoardFrame; readonly today: CalendarDate; readonly jump: Jump; readonly onDay: (day: CalendarDate) => void; readonly onNear: (end: 'before' | 'after') => void }) {
  const { onScroll, settle } = useShellChrome()
  const { model, stored } = frame
  const people = useMemo(() => boardPeople(model), [model])
  // The first and the last day read are not shown: what goes on past them is not known.
  const days = useMemo(() => movementDays(people, model.days.slice(1, -1), today), [people, model.days, today])
  const leaves = useMemo(() => [...stored.values()], [stored])
  const actionsOf = useRowActions(leaves)
  const source = useMemo((): RowSource => ({ today, stored, actionsOf }), [today, stored, actionsOf])
  const list = useRef<HTMLDivElement>(null)
  /** The next scroll is the screen's own. */
  const placed = useRef(false)

  const place = useCallback(
    (top: number) => {
      const element = list.current
      if (element === null) return
      placed.current = Math.round(top) !== Math.round(element.scrollTop)
      element.scrollTop = top
      settle(element.scrollTop)
    },
    [settle],
  )

  // Days read before the ones in sight push them down: what was in sight stays where it was.
  const [first] = days
  const before = useRef<{ readonly day: CalendarDate; readonly top: number } | null>(null)
  useLayoutEffect(() => {
    const element = list.current
    const held = before.current
    if (element !== null && held !== null) {
      const same = element.querySelector<HTMLElement>(`[${DAY}="${held.day}"]`)
      if (same !== null && same.offsetTop !== held.top) place(element.scrollTop + same.offsetTop - held.top)
    }
    const top = first === undefined ? undefined : element?.querySelector<HTMLElement>(`[${DAY}="${first.day}"]`)?.offsetTop
    before.current = first === undefined || top === undefined ? null : { day: first.day, top }
  }, [first, days, place])

  const jumped = useRef(-1)
  useLayoutEffect(() => {
    const element = list.current
    if (element === null || jumped.current === jump.count) return
    // While the days asked for are still read, the last ones show without them, and the jump waits.
    if (!model.days.includes(jump.day)) return
    const target = days.find(({ day }) => day >= jump.day) ?? days.at(-1)
    const at = target === undefined ? null : element.querySelector<HTMLElement>(`[${DAY}="${target.day}"]`)
    jumped.current = jump.count
    if (at !== null) place(at.offsetTop)
  }, [jump, days, model.days, place])

  const read = useCallback(() => {
    const element = list.current
    if (element === null) return
    const line = element.scrollTop + LINES_PX / 2
    const sections = [...element.querySelectorAll<HTMLElement>(`[${DAY}]`)]
    const inSight = sections.find((section) => section.offsetTop + section.offsetHeight > line) ?? sections.at(-1)
    const day = inSight?.getAttribute(DAY)
    if (day !== null && day !== undefined) onDay(day)
    fadeUnder(element, LINES_PX)
    if (element.scrollTop < NEAR_PX) onNear('before')
    if (element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_PX) onNear('after')
  }, [onDay, onNear])
  useEffect(() => {
    read()
  }, [read, days])

  // A row whose end would open behind the bar brings the list up by just enough, never past the headings above it.
  const motion = useRef<{ readonly stop: () => void } | null>(null)
  const onRow: OnRow = ({ opened }) => {
    const element = list.current
    if (element === null || opened === null) return
    const { top, height } = revealed(element, opened)
    const from = element.scrollTop
    const over = top + height - (from + element.clientHeight - BAR_PX)
    const to = over > 0 ? Math.min(from + over, top - LINES_PX) : from
    if (to <= from) return
    motion.current?.stop()
    if (reducedMotion()) {
      element.scrollTop = to
      return
    }
    motion.current = animate(from, to, {
      duration: MOTION.drawerMs / 1000,
      ease: [...EASE],
      onUpdate: (value) => {
        element.scrollTop = value
      },
    })
  }
  const rows = useOpenRow(onRow)
  return (
    <RowListContext value={rows}>
      <div
        ref={list}
        role="region"
        aria-label={t('board.movements')}
        // A region that scrolls must be reachable by keyboard.
        tabIndex={0}
        onPointerDown={() => {
          motion.current?.stop()
        }}
        onScroll={(event) => {
          if (placed.current) placed.current = false
          else onScroll(event.currentTarget.scrollTop)
          read()
        }}
        className="relative h-full overflow-y-auto overscroll-contain px-lg outline-focus -outline-offset-2 focus-visible:outline-2"
      >
        <ol>
          {days.map(({ day, groups }) => (
            <Day key={day} day={day} groups={groups} source={source} />
          ))}
        </ol>
        <div aria-hidden className="h-page-end" />
      </div>
    </RowListContext>
  )
}

export function PhoneMovementsEngine({ today }: { readonly today: CalendarDate }) {
  const { day, select } = useBoardDay()
  const named = day ?? today
  const [reach, setReach] = useState<Reach>(() => movementsReach(named))
  const [jump, setJump] = useState<Jump>({ day: named, count: 0 })
  const [at, setAt] = useState(named)
  const [year, setYear] = useState(false)
  const window = useMemo(() => reachWindow(reach, today), [reach, today])

  const go = useCallback((to: CalendarDate) => {
    setYear(false)
    setReach((held) => (to > held.from && to < held.to ? held : movementsReach(to)))
    setJump((held) => ({ day: to, count: held.count + 1 }))
  }, [])
  // The board is left on the day in sight, once the scroll rests; a day named from outside comes to the top.
  const [left, setLeft] = useState(named)
  const [held, setHeld] = useState(named)
  if (held !== named) {
    setHeld(named)
    if (named !== left) go(named)
  }
  const latest = useRef(select)
  useEffect(() => {
    latest.current = select
  }, [select])
  useEffect(() => {
    if (at === left) return undefined
    const timer = setTimeout(() => {
      setLeft(at)
      latest.current(at)
    }, MOTION.drawerMs)
    return () => {
      clearTimeout(timer)
    }
  }, [at, left])

  const onNear = useCallback((end: 'before' | 'after') => {
    setReach((current) => widerReach(current, end))
  }, [])
  const closeYear = useCallback(() => {
    setYear(false)
  }, [])
  useOverlayLayer(year, closeYear)
  useEscape(year, closeYear)
  return (
    <PhoneBoardScreen
      today={today}
      month={at}
      title={
        <YearTitle
          month={at}
          today={today}
          open={year}
          onOpen={() => {
            // Closed with no month chosen, the list is where it was.
            setJump({ day: at, count: jump.count + 1 })
            setYear(!year)
          }}
        />
      }
      onToday={() => {
        go(today)
      }}
    >
      {year ? (
        <YearJump
          month={at}
          today={today}
          onMonth={(month) => {
            go(dayOfMonth(month, today))
          }}
        />
      ) : (
        <RequestsScope>
          <BoardEngine window={window} today={today} keepLast>
            {(frame) => <Movements frame={frame} today={today} jump={jump} onDay={setAt} onNear={onNear} />}
          </BoardEngine>
        </RequestsScope>
      )}
    </PhoneBoardScreen>
  )
}
