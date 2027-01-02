import type { CalendarDate, Leave } from '@contracts'
import { MOTION } from '@config'
import { t } from '@i18n'
import { boardPeople, movementDays, movementsReach, reachWindow, useBoardDay, useBoardJump, useDeclined, useRowActions, widerReach, type BoardModel, type Declined, type MovementsOfDay, type Reach } from '@logic'
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { BoardEngine, Centered, type BoardFrame } from '../../../../board/BoardEngine'
import { BAR_PX, useComeUp } from '../../../../board/day/comeUp'
import { DayGroups, type RowSource } from '../../../../board/day/DayGroups'
import { dayText } from '../../../../board/day/dayText'
import { RowListContext, useOpenRow } from '../../../../board/day/openRow'
import { fadeDay, fadeUnder } from '../../../../board/day/reveal'
import { SOUGHT_ATTRIBUTE, middleOf, topIn } from '../../../../board/day/sought'
import { MonthJump } from '../../../../board/MonthJump'
import { PhoneBoardScreen } from '../../../../board/PhoneBoardScreen'
import { FailureNotice, LoadingNotice } from '../../../../patterns/Notices'
import { useShellChrome } from '../../../../shell/chrome'
import { useSideBoard } from '../../../../shell/screens/sideBoard'
import { RequestsScope } from '../../../../shell/today/RequestsScope'

// The movements of a phone (D-519): day after day, only the days on which someone leaves, returns or asks to, or was to leave
// and was declined (D-537), and today always. The day and the group in sight stay above their rows, each in its own place. It opens on the board's day, reads
// more days as an end comes near, and leaves the board on the day it stands on. A press on its month opens the small month of
// the timeline, and a day there comes to the top (D-559).

const DAY = 'data-movements'
/** The day's line, under which a group's heading waits: the two heights the theme gives them. */
const LINES_PX = 72
/** The day's line alone. */
const DAY_PX = 40
const NEAR_PX = 600

const Day = memo(function Day({ day, groups, source }: MovementsOfDay & { readonly source: RowSource }) {
  const { today } = source
  return (
    <li {...{ [DAY]: day }} className="pb-lg">
      <h3 className={`sticky top-none z-3 flex h-bar items-center bg-canvas text-day font-bold tabular-nums ${day === today ? 'text-action-solid' : day < today ? 'text-text-muted' : ''}`}>
        <span className="day-left">{dayText(day, today)}</span>
      </h3>
      <DayGroups groups={groups} source={source} headingClass="sticky top-bar z-2 bg-canvas" />
    </li>
  )
})

/** Asks the list to bring a day to its top: a counter, so the same day can be asked again. */
interface Jump {
  readonly day: CalendarDate
  readonly count: number
}

/** What the list tells of, all of it over the same days. */
interface Told {
  readonly model: BoardModel
  readonly stored: ReadonlyMap<string, Leave>
  readonly declined: Declined
}

/** The board with what was declined beside it. While a wider one is read the last whole one stays, so no row comes in late over another. */
function Whole({ frame, children }: { readonly frame: BoardFrame; readonly children: (told: Told) => ReactNode }) {
  const { model, stored } = frame
  const declined = useDeclined(frame.window)
  const [last, setLast] = useState<Told | null>(null)
  if (declined.status === 'ready' && (last?.model !== model || last.stored !== stored || last.declined !== declined.value)) setLast({ model, stored, declined: declined.value })
  if (last !== null) return children(last)
  return <Centered>{declined.status === 'failed' ? <FailureNotice error={declined.error} /> : <LoadingNotice />}</Centered>
}

function Movements({ told, today, jump, onSight, onNear }: { readonly told: Told; readonly today: CalendarDate; readonly jump: Jump; readonly onSight: (sight: Reach) => void; readonly onNear: (end: 'before' | 'after') => void }) {
  const { onScroll, settle } = useShellChrome()
  const { model, declined } = told
  const stored = useMemo(() => new Map([...told.stored, ...declined.stored.map((leave) => [leave.id, leave] as const)]), [told.stored, declined])
  const people = useMemo(() => boardPeople({ ...model, declined: declined.of }), [model, declined])
  // The first and the last day read are not shown: what goes on past them is not known.
  const days = useMemo(() => movementDays(people, model.days.slice(1, -1), today), [people, model.days, today])
  const leaves = useMemo(() => [...stored.values()], [stored])
  const actionsOf = useRowActions(leaves)
  const source = useMemo((): RowSource => ({ today, stored, actionsOf }), [today, stored, actionsOf])
  const list = useRef<HTMLDivElement>(null)
  /** Free room at the list's end, as much as lets the day that is asked for come to the top. */
  const end = useRef<HTMLDivElement>(null)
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

  const makeRoom = useCallback((top: number) => {
    const element = list.current
    if (element === null || end.current === null) return
    const without = element.scrollHeight - end.current.offsetHeight
    end.current.style.height = `${String(Math.max(0, top + element.clientHeight - without))}px`
  }, [])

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
    // What was read after them takes the place of the free room.
    if (element !== null) makeRoom(element.scrollTop)
  }, [first, days, place, makeRoom])

  const jumped = useRef(-1)
  useLayoutEffect(() => {
    const element = list.current
    if (element === null || jumped.current === jump.count) return
    // While the days asked for are still read, the last ones show without them, and the jump waits.
    if (!model.days.includes(jump.day)) return
    const target = days.find(({ day }) => day >= jump.day) ?? days.at(-1)
    const at = target === undefined ? null : element.querySelector<HTMLElement>(`[${DAY}="${target.day}"]`)
    jumped.current = jump.count
    if (at === null) return
    // A request that was looked for stands in the middle, with the days around it (D-587).
    const row = jump.count === 0 ? at.querySelector<HTMLElement>(`[${SOUGHT_ATTRIBUTE}]`) : null
    const middle = row === null ? null : element.scrollTop + topIn(element, row) - middleOf(row.offsetHeight, { height: element.clientHeight, over: LINES_PX, under: BAR_PX })
    const top = middle === null ? at.offsetTop : Math.max(0, middle)
    makeRoom(top)
    place(top)
  }, [jump, days, model.days, place, makeRoom])

  const read = useCallback(() => {
    const element = list.current
    if (element === null) return
    const line = element.scrollTop + LINES_PX / 2
    const sections = [...element.querySelectorAll<HTMLElement>(`[${DAY}]`)]
    const inSight = sections.find((section) => section.offsetTop + section.offsetHeight > line) ?? sections.at(-1)
    const from = inSight?.getAttribute(DAY)
    const foot = element.scrollTop + element.clientHeight
    const to = sections.findLast((section) => section.offsetTop < foot)?.getAttribute(DAY)
    if (from !== null && from !== undefined) onSight({ from, to: to ?? from })
    fadeUnder(element, LINES_PX)
    fadeDay(element, sections, { line: LINES_PX, dayLine: DAY_PX })
    if (element.scrollTop < NEAR_PX) onNear('before')
    if (element.scrollHeight - element.scrollTop - element.clientHeight < NEAR_PX) onNear('after')
  }, [onSight, onNear])
  useEffect(() => {
    read()
  }, [read, days])

  const { onRow, stop } = useComeUp(() => list.current, LINES_PX)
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
          stop()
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
        <div aria-hidden className="h-board-end" />
        <div ref={end} aria-hidden />
      </div>
    </RowListContext>
  )
}

export function PhoneMovementsEngine({ today }: { readonly today: CalendarDate }) {
  const { day, select } = useBoardDay()
  const sought = useBoardJump()
  const named = day ?? today
  const [opening] = useState(sought?.start_date ?? named)
  const [reach, setReach] = useState<Reach>(() => movementsReach(opening))
  const [jump, setJump] = useState<Jump>({ day: opening, count: 0 })
  const [sight, setSight] = useState<Reach>({ from: named, to: named })
  const at = sight.from
  const window = useMemo(() => reachWindow(reach, today), [reach, today])

  const go = useCallback((to: CalendarDate) => {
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

  // A new request is written for the day the list rests on, as on the calendar for the one chosen (D-559).
  const { chooseDay } = useShellChrome()
  useEffect(() => {
    chooseDay(left)
    return () => {
      chooseDay(null)
    }
  }, [chooseDay, left])

  const onSight = useCallback((seen: Reach) => {
    setSight((current) => (current.from === seen.from && current.to === seen.to ? current : seen))
  }, [])
  const side = useSideBoard()
  const onNear = useCallback((end: 'before' | 'after') => {
    setReach((current) => widerReach(current, end))
  }, [])
  return (
    <PhoneBoardScreen
      today={today}
      month={at}
      sight={sight}
      title={<MonthJump month={at} today={today} small={side} onDay={go} />}
      onToday={() => {
        go(today)
      }}
    >
      <RequestsScope>
        <BoardEngine window={window} today={today} keepLast>
          {(frame) => <Whole frame={frame}>{(told) => <Movements told={told} today={today} jump={jump} onSight={onSight} onNear={onNear} />}</Whole>}
        </BoardEngine>
      </RequestsScope>
    </PhoneBoardScreen>
  )
}
