import { DOM } from '@config'
import type { CalendarDate, SoldierId } from '@contracts'
import { t } from '@i18n'
import { dayEvents, dayRest, fullName, type BoardPerson } from '@logic'
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { DayGroups, EventRow, Fold, type RowSource } from '../../../../board/day/DayGroups'
import { dayText } from '../../../../board/day/dayText'
import { RowListContext, useOpenRow, type OnRow } from '../../../../board/day/openRow'
import { fadeUnder, revealed } from '../../../../board/day/reveal'
import { useShellChrome } from '../../../../shell/chrome'
import type { DaySheet } from './daySheet'
import type { Stop } from './place'

// The day of a phone's calendar (D-518), a part of the page and not a sheet over it: its title, what moves on it, and
// everyone else, folded. A row that opens in half a screen raises the day with it, and closing it goes back to where the
// reader was.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
/** Room a group's heading keeps above a row brought up under it. */
const HEADING_PX = 34

export interface PhoneDayProps {
  readonly day: CalendarDate
  readonly people: readonly BoardPerson[]
  readonly source: RowSource
  readonly sheet: DaySheet
  readonly stop: Stop
  /** Starts a leave of a soldier who is present, on this day; NULL where nobody may ask for one. */
  readonly onAsk: (soldierId: SoldierId) => (() => void) | null
}

export function PhoneDay({ day, people, source, sheet, stop, onAsk }: PhoneDayProps) {
  const chrome = useShellChrome()
  const list = useRef<HTMLDivElement | null>(null)
  /** Where the reader was in half a screen, when a row raised the day; a drag since forgets it. */
  const raised = useRef<number | null>(null)
  const [room, setRoom] = useState(0)
  const [move, setMove] = useState<{ readonly to: number } | null>(null)
  const groups = useMemo(() => dayEvents(people, day, 'covered'), [people, day])
  const rest = useMemo(() => dayRest(people, day), [people, day])

  const { bindList } = sheet
  const bind = useCallback(
    (element: HTMLDivElement | null) => {
      list.current = element
      bindList(element)
    },
    [bindList],
  )

  const onRow: OnRow = ({ opened }) => {
    const element = list.current
    if (element === null) return
    if (opened === null) {
      const back = raised.current
      raised.current = null
      if (back !== null && sheet.stop() === 2) sheet.goWith(1, back)
      return
    }
    const { top, content } = revealed(element, opened)
    if (sheet.stop() === 1) raised.current = element.scrollTop
    const to = Math.max(0, top - (opened.closest(DOM.dayGroup) === null ? 0 : HEADING_PX))
    // The last rows come to the top too: the list has free room at its end for as long as it takes.
    setRoom(Math.max(0, to + sheet.listPx(2) - (content - room)))
    setMove({ to })
  }
  const rows = useOpenRow(onRow)
  // Once that room is there, the day and its rows move as one.
  useLayoutEffect(() => {
    if (move !== null) sheet.goWith(2, move.to)
  }, [sheet, move])
  // A finger that lowered the day decided where it stands.
  useLayoutEffect(() => {
    if (stop !== 2) raised.current = null
  }, [stop])

  return (
    <RowListContext value={rows}>
      <div className="shrink-0 px-lg pt-xs pb-snug">
        <h3>
          <AriaButton
            aria-expanded={stop === 2}
            onPress={() => {
              raised.current = null
              sheet.goTo(stop === 1 ? 2 : 1)
            }}
            className={`w-full cursor-pointer rounded-control px-sm py-xs text-start text-day font-bold tabular-nums ${FOCUS}`}
          >
            {dayText(day)}
          </AriaButton>
        </h3>
      </div>
      <div
        ref={bind}
        onScroll={(event) => {
          chrome.onScroll(event.currentTarget.scrollTop)
          fadeUnder(event.currentTarget, 0)
        }}
        className="relative min-h-none flex-1 touch-pan-y overflow-y-auto overscroll-contain px-lg"
      >
        <DayGroups groups={groups} source={source} headingClass="sticky top-none z-2 bg-canvas" />
        <Fold label={t('board.present')} card={false}>
          {rest.present.length === 0 ? <Nobody /> : null}
          {rest.present.map(({ soldier }) => {
            const ask = onAsk(soldier.id)
            const name = fullName(soldier)
            return (
              <li key={soldier.id}>
                {ask === null ? (
                  <span className={NAME}>{name}</span>
                ) : (
                  <AriaButton onPress={ask} className={`${NAME} cursor-pointer data-pressed:bg-board-away ${FOCUS}`}>
                    {name}
                  </AriaButton>
                )}
              </li>
            )
          })}
        </Fold>
        <Fold label={t('board.home')} card={false}>
          {rest.home.length === 0 ? <Nobody /> : null}
          {rest.home.map((event) => (
            <li key={event.entry.leave.id}>
              <EventRow event={event} source={source} inside />
            </li>
          ))}
        </Fold>
        <div aria-hidden className="h-board-end" />
        <div aria-hidden style={{ height: room }} />
      </div>
    </RowListContext>
  )
}

const NAME = 'flex min-h-touch w-full items-center rounded-control px-lg text-start text-heading font-semibold'

function Nobody() {
  return <li className="px-lg pb-sm text-body text-text-muted">{t('board.nobody')}</li>
}
