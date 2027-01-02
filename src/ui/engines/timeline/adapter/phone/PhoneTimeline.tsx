import { NEW_ENTITY, PANEL_IDS, type RowSize } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import {
  boardPress,
  useBoardJump,
  useBoardMark,
  useLeaveCreation,
  useMayAct,
  usePanel,
  useRoundMoves,
  type BoardItem,
  type BoardLeave,
  type BoardPress,
} from '@logic'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BoardFrame } from '../../../../board/BoardEngine'
import { BAR_PX } from '../../../../board/day/comeUp'
import { middleOf, putAt, useOnceSought } from '../../../../board/day/sought'
import { headingLabel } from '../../../../board/labels'
import { useShellChrome } from '../../../../shell/chrome'
import { DayHead, DayLines, DayTints } from './PhoneDays'
import { PhoneRow } from './PhoneRow'
import type { DayCounts } from '../../core/fit'
import { useLift } from './lift'
import { useRowNames } from './names'
import { DAY, NAMES, splits, useSight, type Sight, type SightHandle } from './sight'

// The timeline of a phone (D-511): a row for each soldier, the names and the dates always in sight, whole days at every
// zoom. The names' column and the dates are the ground's own color, and what passes under them stops at their edge in a clean
// cut, still or moving: a fade would hide a part of the first day (D-539). A name and a date only mark; a press inside the board opens the leave
// under it, or a new one with the soldier and the day (`boardPress`).

/** The names' ground starts this far off the screen, so a scroll that rests on a part of a pixel shows nothing beside it. */
const EDGE_PX = 1

export interface PhoneTimelineProps {
  readonly frame: BoardFrame
  /** The rows shown: the board's, or some of them. The names' column stays as wide as all of them ask for. */
  readonly shown: readonly BoardItem[]
  /** What stands in the rows' place where none is shown. */
  readonly empty: ReactNode
  readonly size: RowSize
  /** How many days were asked for. */
  readonly wanted: number
  /** The fewest and the most days it shows. */
  readonly counts: DayCounts
  /** The first day in sight when the board opens. */
  readonly opening: CalendarDate
  /** The days in sight as the board last rested: what stands on them alone sets the rows' heights. */
  readonly rest: Sight
  readonly onSight: (sight: Sight) => void
  readonly onRest: (sight: Sight) => void
  readonly onCount: (count: number) => void
  /** The day the reader is on, which a shorter range never drops. */
  readonly on: CalendarDate
  /** The month, in the names' corner, while the board stands alone (focus mode, a phone on its side); NULL where the head names it. */
  readonly corner: ReactNode
  /** A press on a date; absent where it only marks. */
  readonly onDate?: ((day: CalendarDate) => void) | undefined
  /** A day stands over the foot of the board: the last rows scroll clear of it. */
  readonly under: boolean
  /** Hands over what moves the board to a day, and NULL when it leaves. */
  readonly bind: (handle: SightHandle | null) => void
}

function useWidth(element: HTMLElement | null): number {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (element === null) return undefined
    const measure = () => {
      // While the edge of a day beside it moves, the board is as it was (D-596).
      if (splits(element)) return
      setWidth(element.clientWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [element])
  return width
}

export function PhoneTimeline({ frame, shown, empty, size, wanted, counts, opening, on, corner, onDate, under, rest, onSight, onRest, onCount, bind }: PhoneTimelineProps) {
  const { days, today, items, leaves } = frame.model
  const { openLeave } = frame
  const panel = usePanel()
  const { mark, toggle } = useBoardMark()
  const sought = useBoardJump()
  const { bindScroller: bindToShell, onScroll, settle } = useShellChrome()
  const [scroller, setScroller] = useState<HTMLElement | null>(null)
  const [list, setList] = useState<HTMLElement | null>(null)
  const screenPx = useWidth(scroller)
  const head = useRef<HTMLDivElement>(null)
  const bindScroller = useCallback(
    (element: HTMLElement | null) => {
      setScroller(element)
      bindToShell(element)
    },
    [bindToShell],
  )
  const soldiers = useMemo(() => items.flatMap((item) => (item.kind === 'soldier' ? [item.soldier] : [])), [items])
  const names = useRowNames(list, soldiers, screenPx, counts.most)
  const sight = useSight(scroller, { days, namesPx: names.px, wanted, counts, opening, on, onSight, onRest, onCount })
  useEffect(() => {
    bind(sight)
    return () => {
      bind(null)
    }
  }, [bind, sight])

  // The soldier whose request was looked for stands in the middle of the rows (D-587).
  useOnceSought(sought !== null, () => {
    const row = scroller?.querySelector<HTMLElement>(`[data-soldier="${sought?.soldier_id ?? ''}"]`) ?? null
    if (scroller === null || row === null || screenPx === 0) return false
    putAt(scroller, row, middleOf(row.offsetHeight, { height: scroller.clientHeight, over: head.current?.offsetHeight ?? 0, under: BAR_PX }))
    settle(scroller.scrollTop)
    return true
  })

  const stored = useMemo(() => [...frame.stored.values()], [frame.stored])
  const moves = useRoundMoves(stored)
  const mayAct = useMayAct(stored)
  const creation = useLeaveCreation(soldiers)
  const creatable = useMemo(() => new Set(creation.soldiers.map((soldier) => soldier.id)), [creation.soldiers])
  const pressOf = useMemo(() => {
    const byId = new Map<SoldierId, (day: CalendarDate, leave: BoardLeave | null) => BoardPress>()
    for (const { id } of soldiers) byId.set(id, (day, leave) => boardPress({ soldierId: id, day, today, leave, mayAct, mayAsk: creatable.has(id) }))
    return byId
  }, [soldiers, today, mayAct, creatable])
  const { open } = panel
  /** Whose row was pressed last: the drawer that is open belongs to it. */
  const [pressed, setPressed] = useState<SoldierId | null>(null)
  const room = useLift(scroller, panel.panel === PANEL_IDS.leaves ? pressed : null)
  const press = useMemo(() => {
    const byId = new Map<SoldierId, (press: BoardPress) => void>()
    for (const { id } of soldiers) {
      byId.set(id, (started) => {
        if (sight.consumed()) return
        if (started.kind === 'leave' || started.kind === 'new') setPressed(id)
        if (started.kind === 'leave') openLeave(started.leaveId)
        if (started.kind === 'new') open(PANEL_IDS.leaves, { entity: NEW_ENTITY, draft: started.draft })
        if (started.kind === 'mark') toggle({ soldier_id: id })
      })
    }
    return byId
  }, [soldiers, sight, openLeave, open, toggle])
  const markRow = useMemo(() => {
    const byId = new Map<SoldierId, () => void>()
    for (const { id } of soldiers) {
      byId.set(id, () => {
        if (!sight.consumed()) toggle({ soldier_id: id })
      })
    }
    return byId
  }, [soldiers, sight, toggle])
  const markDay = useCallback(
    (day: CalendarDate) => {
      if (sight.consumed()) return
      if (onDate === undefined) toggle({ day })
      else onDate(day)
    },
    [sight, toggle, onDate],
  )

  const first = days.indexOf(rest.lead)
  const markedIndex = mark?.day === undefined ? -1 : days.indexOf(mark.day)

  return (
    <div
      ref={bindScroller}
      role="region"
      aria-label={t('timeline.label')}
      // A region that scrolls must be reachable by keyboard.
      tabIndex={0}
      onScroll={(event) => {
        onScroll(event.currentTarget.scrollTop)
      }}
      // Two fingers scale the days here, so the browser does not zoom the page under them.
      className="board-days group/board isolate h-full touch-pan-x touch-pan-y overflow-auto overscroll-contain outline-focus -outline-offset-2 focus-visible:outline-2"
    >
      <div className="relative flex min-h-full flex-col" style={{ width: `calc(var(${NAMES}) + var(${DAY}) * ${String(days.length)})` }}>
        <div ref={head} role="group" aria-label={t('board.days')} className="sticky top-none z-3 h-bar shrink-0 bg-canvas">
          <DayHead days={days} today={today} marked={mark?.day} onMark={markDay} />
          {/* Over the first days as they pass under the names. */}
          <div className="sticky z-1 flex h-full items-center bg-canvas ps-lg text-heading font-extrabold" style={{ insetInlineStart: -EDGE_PX, width: `calc(var(${NAMES}) + ${String(EDGE_PX)}px)` }}>
            {corner}
          </div>
        </div>
        {/* The days run on to the end of the screen, under the last row too (D-527). */}
        <div className={`relative ${shown.length > 0 ? 'flex-1' : ''}`}>
          <DayTints days={days} marked={mark?.day} />
          {/* No swipe goes past these two (D-561). */}
          <span aria-hidden hidden data-fence className="beside-names pointer-events-none absolute inset-y-none w-hairline snap-start snap-always" />
          <span aria-hidden hidden data-fence className="beside-names pointer-events-none absolute inset-y-none w-hairline snap-start snap-always" />
          <DayLines days={days} today={today} />
          {/* The names' own ground: opaque to its edge, where the days stop. */}
          <div aria-hidden className="pointer-events-none absolute inset-none z-2">
            <span data-names-ground className="sticky block h-full bg-canvas" style={{ insetInlineStart: -EDGE_PX, width: `calc(var(${NAMES}) + ${String(EDGE_PX)}px)` }} />
          </div>
          <ul ref={setList} aria-label={t('timeline.names')} className="text-row font-semibold">
            {shown.map((item) =>
              item.kind === 'group' ? (
                <li key={item.key}>
                  <h2 className="sticky start-none z-2 flex w-fit px-lg pt-lg pb-xs text-small font-bold text-text-muted">{headingLabel(item.label)}</h2>
                </li>
              ) : (
                <li key={item.key} data-soldier={item.soldier.id}>
                  <PhoneRow
                    item={item}
                    name={names.of(item.soldier)}
                    days={days}
                    today={today}
                    leaves={leaves.get(item.soldier.id)}
                    moves={moves}
                    size={size}
                    first={first}
                    last={first + rest.count - 1}
                    marked={mark?.soldier_id === item.soldier.id}
                    sought={sought?.soldier_id === item.soldier.id ? sought.leave_id : null}
                    crossed={mark?.soldier_id === item.soldier.id && markedIndex >= 0 ? markedIndex : null}
                    onMark={markRow.get(item.soldier.id) ?? NOTHING}
                    pressOf={pressOf.get(item.soldier.id) ?? NO_PRESS}
                    onPress={press.get(item.soldier.id) ?? NOTHING}
                  />
                </li>
              ),
            )}
          </ul>
          {/* The last row scrolls clear of the tab bar (S12). */}
          <div aria-hidden className={under ? 'h-day-share' : 'h-board-end'} />
          {/* The room that lets a last row come up above its drawer (D-521). */}
          {room === 0 ? null : <div aria-hidden style={{ height: room }} />}
        </div>
        {shown.length > 0 ? null : (
          <div className="sticky start-none flex justify-center pt-2xl" style={{ width: screenPx }}>
            {empty}
          </div>
        )}
      </div>
    </div>
  )
}

const NOTHING = () => undefined
const NO_PRESS = (): BoardPress => ({ kind: 'none' })
