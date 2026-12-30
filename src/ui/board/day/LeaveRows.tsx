import type { Leave, LeaveId } from '@contracts'
import { requestName, useLeaveTypes, useRowActions, useSoldiersWithArchived, useToday } from '@logic'
import { useCallback } from 'react'
import { leaveDatesText, personNames, typeNameOf } from '../../modules/leaves/leaveText'
import { LoadingNotice } from '../../patterns/Notices'
import { usePageScroll } from '../../shell/pageScroll'
import { iconOf } from '../../theme/icons'
import { useComeUp } from './comeUp'
import { LeaveRow } from './LeaveRow'
import { RowListContext, useOpenRow } from './openRow'

// A list of requests outside the board, in the board's own rows (D-520): the requests that wait for the actor, and the
// actor's own, which have no cards but a line at their side (D-532). A row opens in its place, with its dates and what may be done, and no drawer opens for it.

const NO_ROWS: readonly never[] = []
/** What a page keeps in sight over a row it brings up. */
const LINES_PX = 60

interface RowsProps {
  readonly leaves: readonly Leave[]
  /** The rows are the reader's own: what each was asked for, in place of who. */
  readonly own?: boolean
  /** The request a notification led to: its row opens once, or only comes into sight when it offers nothing (D-523). */
  readonly named?: LeaveId | null
  readonly onLed?: () => void
}

export function LeaveRows({ leaves, own = false, named = null, onLed }: RowsProps) {
  const soldiers = useSoldiersWithArchived()
  const types = useLeaveTypes()
  const today = useToday()
  const actionsOf = useRowActions(leaves)
  const page = usePageScroll()
  const { onRow } = useComeUp(
    useCallback(() => page, [page]),
    LINES_PX,
  )
  const rows = useOpenRow(onRow)
  // A name or a type that is still on its way is not written as an unknown one in the meantime.
  if (today === null || types.status === 'loading' || (!own && soldiers.status === 'loading')) return <LoadingNotice />
  const nameOf = personNames(soldiers.status === 'ready' ? soldiers.value : NO_ROWS)
  const typeList = types.status === 'ready' ? types.value : NO_ROWS
  return (
    <RowListContext value={rows}>
      <ul className={`flex flex-col ${own ? 'gap-md' : 'gap-sm'}`}>
        {leaves.map((leave) => {
          const type = typeList.find((entry) => entry.id === leave.leave_type_id) ?? null
          return (
            <li key={leave.id}>
              <LeaveRow
                leave={leave}
                name={own ? requestName(leave, typeNameOf(type)) : nameOf(leave.soldier_id)}
                reason={own ? null : { Icon: iconOf(type?.icon_key ?? null), text: typeNameOf(type) }}
                note={leaveDatesText(leave)}
                today={today}
                actions={actionsOf(leave.id)}
                answered={own}
                beside={own}
                named={page !== null && leave.id === named}
                {...(onLed === undefined ? {} : { onLed })}
              />
            </li>
          )
        })}
      </ul>
    </RowListContext>
  )
}
