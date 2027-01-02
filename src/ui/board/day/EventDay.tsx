import { DOM } from '@config'
import type { CalendarDate } from '@contracts'
import { t } from '@i18n'
import { useBoardJump, type DayStop } from '@logic'
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { formatDate } from '../../patterns/dates'
import { useShellChrome } from '../../shell/chrome'
import type { DayStand } from './dayStand'
import { RowListContext, useOpenRow, type OnRow } from './openRow'
import { fadeTop, fadeUnder, fits, revealed } from './reveal'
import { SOUGHT_ATTRIBUTE, middleOf, putAt, useOnceSought } from './sought'

// The day of a calendar in the pilot's two screens (D-536), on the screen's own ground with no card and no grip: its number,
// large, its weekday beside it, and what is on it. A row that opens in half a screen raises the day with it, and closing it
// goes back to where the reader was (D-518). Beside the board, or under the timeline, it stands still, and the row comes to
// its top there (D-564).

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
/** Room a group's heading keeps above a row brought up under it. */
const HEADING_PX = 34

function DayName({ day }: { readonly day: CalendarDate }) {
  return (
    <>
      <span className="text-title font-bold tracking-tight tabular-nums">{formatDate(day, 'day')}</span>
      <span className="text-body font-semibold text-text-muted">{formatDate(day, 'weekdayLong')}</span>
      <span className="sr-only">{formatDate(day, 'monthYear')}</span>
    </>
  )
}

const HEAD = 'flex min-h-head shrink-0 items-center justify-between gap-sm ps-md pe-lg'
const NAME = 'flex min-h-touch items-baseline gap-sm px-sm whitespace-nowrap'

/** A day as it comes in beside the one in sight (D-590): the same, at its first row. Seen only on its way. */
export function DayAround({ day, aside = null, children }: Pick<EventDayProps, 'day' | 'aside' | 'children'>) {
  return (
    <>
      <div className={HEAD}>
        <span className={NAME}>
          <DayName day={day} />
        </span>
        {aside}
      </div>
      <div className="min-h-none flex-1 overflow-hidden px-lg">{children}</div>
    </>
  )
}

export interface EventDayProps {
  readonly day: CalendarDate
  readonly sheet: DayStand
  /** NULL for a day that stands still. */
  readonly stop: DayStop | null
  /** What stands across from the day's name. */
  readonly aside?: ReactNode
  /** What is shown asks for the whole screen (D-570): the day rises for it, and goes back to where it was after it. */
  readonly full?: boolean | undefined
  readonly children: ReactNode
}

export function EventDay({ day, sheet, stop, aside = null, full = false, children }: EventDayProps) {
  const chrome = useShellChrome()
  const list = useRef<HTMLDivElement | null>(null)
  const edge = useRef<HTMLDivElement>(null)
  const foot = useRef<HTMLDivElement>(null)
  const [room, setRoom] = useState(0)
  const [move, setMove] = useState<{ readonly to: number } | null>(null)
  const { bindList } = sheet
  const bind = useCallback(
    (element: HTMLDivElement | null) => {
      list.current = element
      bindList(element)
    },
    [bindList],
  )
  const goBack = useCallback(() => {
    const back = sheet.remembered()
    sheet.remember(null)
    if (back !== null && sheet.stop() === 2) sheet.goWith(1, back)
  }, [sheet])
  const onRow: OnRow = ({ opened }) => {
    const element = list.current
    if (element === null) return
    if (opened === null) {
      // The report took the rows away: the way back is after it.
      if (!full) goBack()
      return
    }
    const row = revealed(element, opened)
    const over = opened.closest(DOM.dayGroup) === null ? 0 : HEADING_PX
    // A row with room where the day stands moves nothing: only one that would be cut raises the day (D-569).
    if (sheet.stop() === 1 && fits(row, { scrollTop: element.scrollTop, height: sheet.listPx(1), over, under: foot.current?.offsetHeight ?? 0 })) return
    if (sheet.stop() === 1) sheet.remember(element.scrollTop)
    const to = Math.max(0, row.top - over)
    // The last rows come to the top too: the list has free room at its end for as long as it takes.
    setRoom(Math.max(0, to + sheet.listPx(2) - (row.content - room)))
    setMove({ to })
  }
  const rows = useOpenRow(onRow)
  // Once that room is there, the day and its rows move as one.
  useLayoutEffect(() => {
    if (move !== null) sheet.goWith(2, move.to)
  }, [sheet, move])
  // A finger that lowered the day decided where it stands.
  useLayoutEffect(() => {
    if (stop !== 2) sheet.remember(null)
  }, [stop, sheet])
  const sought = useBoardJump()
  useOnceSought(sought !== null, () => {
    const element = list.current
    const row = element?.querySelector<HTMLElement>(`[${SOUGHT_ATTRIBUTE}]`) ?? null
    const height = sheet.listPx(sheet.stop())
    if (element === null || row === null || height === 0) return false
    putAt(element, row, middleOf(row.offsetHeight, { height, over: 0, under: foot.current?.offsetHeight ?? 0 }))
    chrome.settle(element.scrollTop)
    return true
  })
  const shownFull = useRef(full)
  useLayoutEffect(() => {
    if (shownFull.current === full) return
    shownFull.current = full
    if (!full) goBack()
    else if (sheet.stop() === 1) {
      sheet.remember(list.current?.scrollTop ?? 0)
      sheet.goWith(2, 0)
    }
  }, [full, goBack, sheet])
  return (
    <RowListContext value={rows}>
      <div className={HEAD}>
        <h3 className="min-w-none">
          {stop === null ? (
            <span className={NAME}>
              <DayName day={day} />
            </span>
          ) : (
            <AriaButton
              aria-expanded={stop === 2}
              onPress={() => {
                sheet.remember(null)
                sheet.goTo(stop === 1 ? 2 : 1)
              }}
              className={`${NAME} cursor-pointer rounded-control text-start ${FOCUS}`}
            >
              <DayName day={day} />
            </AriaButton>
          )}
        </h3>
        {aside}
      </div>
      <div
        ref={bind}
        onScroll={(event) => {
          chrome.onScroll(event.currentTarget.scrollTop)
          fadeUnder(event.currentTarget, HEADING_PX)
          fadeTop(event.currentTarget, edge.current)
        }}
        className="relative min-h-none flex-1 touch-pan-y overflow-y-auto overscroll-contain px-lg"
      >
        {/* Rows go under the day's own line softly; a heading that waits there stands over this. */}
        <div ref={edge} aria-hidden className="pointer-events-none sticky top-none z-1 h-none">
          <span className="board-under fade-down absolute inset-x-none top-none bg-canvas" />
        </div>
        {children}
        <div aria-hidden className="h-board-end" />
        <div aria-hidden style={{ height: room }} />
      </div>
      {/* What the floating row covers of the list. Measured, never seen. */}
      <div ref={foot} aria-hidden className={`pointer-events-none invisible absolute bottom-none ${stop === null ? '' : 'h-dock-foot'}`} />
    </RowListContext>
  )
}

/** Nothing on the day: one quiet line. */
export function NoEvents() {
  return <p className="px-sm py-sm text-body text-text-muted">{t('screens.noEvents')}</p>
}
