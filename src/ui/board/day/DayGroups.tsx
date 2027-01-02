import type { CalendarDate, Leave, LeaveId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, useBoardJump, type DayEvent, type DayGroup, type DayGroupKind, type DayRow, type RowAction } from '@logic'
import { ArrowDownRight, ArrowUpLeft, ChevronDown, Clock, X, type LucideIcon } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { SectionTitle } from '../../kit/SectionTitle'
import { LeaveRow } from './LeaveRow'
import { reasonOf } from './reason'
import { useRowList, useUnfolded } from './openRow'

// A day in rows (D-517), the same in the calendar and in the movements: what waits, who leaves and who returns, each group
// under a sign and a word together. One quiet line runs beside all of them, from the day to the end of its last row, and the
// signs sit on it (D-528): it is what says where a day ends. The rows are the calendar's own (D-537): a stripe, the words and
// a sign across from them. The ordinary leaves of a day are one such row, which opens to its names.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const WORD = ' '
const CHEVRON = 20
const LINE = 'pointer-events-none absolute start-day-line-at w-hairline bg-board-line'

/** What the rows are drawn from, beside the day itself. */
export interface RowSource {
  readonly today: CalendarDate
  readonly stored: ReadonlyMap<string, Leave>
  readonly actionsOf: (leaveId: LeaveId) => readonly RowAction[]
}

const HEADINGS: Readonly<Record<DayGroupKind, { readonly labelKey: I18nKey; readonly Icon: LucideIcon; readonly look: string }>> = {
  waiting: { labelKey: 'board.groups.waiting', Icon: Clock, look: 'bg-board-away text-text' },
  leaving: { labelKey: 'board.groups.leaving', Icon: ArrowUpLeft, look: 'bg-board-away text-text' },
  returning: { labelKey: 'board.groups.returning', Icon: ArrowDownRight, look: 'bg-board-present text-on-board-present' },
  declined: { labelKey: 'board.groups.declined', Icon: X, look: 'bg-board-away text-text' },
}

export function EventRow({ event, source, inside = false }: { readonly event: DayEvent; readonly source: RowSource; readonly inside?: boolean }) {
  const { entry } = event
  const stored = source.stored.get(entry.leave.id)
  if (stored === undefined) return null
  return (
    <LeaveRow
      leave={stored}
      name={fullName(entry.soldier)}
      reason={reasonOf(event)}
      note={event.sameDay ? t('board.sameDay') : null}
      today={source.today}
      actions={source.actionsOf(entry.leave.id)}
      told={!inside}
      inside={inside}
    />
  )
}

/** A row that opens to other rows: the soldiers of one event, settled as an approved leave is, or whoever did not move that day. */
export function Fold({ label, settled = false, opens = false, children }: { readonly label: string; readonly settled?: boolean; /** It stands open when it comes into sight. */ readonly opens?: boolean; readonly children: ReactNode }) {
  const [open, setOpen] = useState(opens)
  const { shown, folding } = useUnfolded(open)
  const panel = useId()
  const box = useRef<HTMLDivElement>(null)
  const list = useRowList()
  return (
    <div ref={box}>
      <AriaButton
        aria-expanded={open}
        {...(shown ? { 'aria-controls': panel } : {})}
        onPress={() => {
          setOpen(!open)
          list.unfolded(open ? null : box.current)
        }}
        className={`flex ${settled ? 'min-h-action px-sm' : 'min-h-tab px-lg'} w-full cursor-pointer items-center gap-md rounded-card text-start text-heading font-semibold data-pressed:bg-board-away ${FOCUS}`}
      >
        {settled ? <span aria-hidden data-stripe="approved" className="h-2xl w-xs shrink-0 rounded-full bg-status-approved" /> : null}
        <span className="min-w-none flex-1">{label}</span>
        <ChevronDown aria-hidden size={CHEVRON} strokeWidth={2.2} className={`shrink-0 text-text-muted transition-transform duration-drawer ease-standard ${open ? 'rotate-180' : ''}`} />
      </AriaButton>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>
            <ul className={`flex flex-col pb-sm ${settled ? 'ps-sm' : ''}`}>{children}</ul>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Row({ row, source }: { readonly row: DayRow; readonly source: RowSource }) {
  const sought = useBoardJump()?.leave_id
  const [only] = row.events
  if (only === undefined) return null
  if (row.events.length === 1) return <EventRow event={only} source={source} />
  return (
    <Fold label={[String(row.events.length), t('board.soldiers')].join(WORD)} settled opens={row.events.some(({ entry }) => entry.leave.id === sought)}>
      {row.events.map((event) => (
        <li key={event.entry.leave.id}>
          <EventRow event={event} source={source} inside />
        </li>
      ))}
    </Fold>
  )
}

/** The groups of a day. `headingClass` is where a list lets a heading wait while its rows pass under it. */
export function DayGroups({ groups, source, headingClass }: { readonly groups: readonly DayGroup[]; readonly source: RowSource; readonly headingClass: string }) {
  if (groups.length === 0) return <p className="pb-sm text-body text-text-muted">{t('board.noMovements')}</p>
  return (
    <div className="relative flex flex-col gap-sm">
      <span aria-hidden data-day-line className={`${LINE} inset-y-none`} />
      {groups.map(({ kind, rows }) => {
        const { labelKey, Icon, look } = HEADINGS[kind]
        return (
          <section key={kind} data-group={kind}>
            <h4 className={`flex h-control items-center gap-cozy text-small font-bold text-text-muted ${headingClass}`}>
              {/* The heading has a ground of its own as it waits above the rows, so the line runs over it too. */}
              <span aria-hidden className={`${LINE} inset-y-none`} />
              <SectionTitle Icon={Icon} look={look} size="list" className="day-left">
                {t(labelKey)}
              </SectionTitle>
              {/* What passes under the heading fades, and only while something does (S11). */}
              <span aria-hidden className="board-under fade-down pointer-events-none absolute start-day-line end-none top-full bg-canvas" />
            </h4>
            <ul className="flex flex-col gap-sm ps-day-line pt-2xs">
              {rows.map((row) => (
                <li key={row.key}>
                  <Row row={row} source={source} />
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
