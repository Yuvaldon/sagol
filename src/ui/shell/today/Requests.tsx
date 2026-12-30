import { PANEL_IDS } from '@config'
import type { Leave } from '@contracts'
import { t } from '@i18n'
import { useLeaveActions, useLeaveTypes, usePanel, useSoldiersWithArchived } from '@logic'
import { leaveDatesText, leaveDaysText, personNames, typeNameOf } from '../../modules/leaves/leaveText'
import { LoadingNotice } from '../../patterns/Notices'
import { SwipeRow } from '../../patterns/SwipeRow'
import { REQUEST_ATTRIBUTE, useRequestActions } from './requestActions'

// Requests that wait for the actor (D-459, D-120), answered in place by a swipe (D-498): ✓ and ✕ under each row, for
// who may give each answer. The row itself opens the request. A leave of the round has no ✕ here: its card decides
// between the move and the original dates (OI-394). The answer and everything it brings belong to the screen
// (`RequestsScope`).

const SEPARATOR = ' · '
const WORD = ' '
const NO_ROWS: readonly never[] = []
const ROW =
  'flex min-h-touch w-full min-w-none cursor-pointer flex-col justify-center py-xs text-start outline-focus -outline-offset-2 data-focus-visible:outline-2'

function RequestRow({ leave, name, detail }: { readonly leave: Leave; readonly name: string; readonly detail: string }) {
  const panel = usePanel()
  const may = useLeaveActions(leave)
  const actions = useRequestActions()
  const round = leave.batch_id !== null
  return (
    <li className="border-b border-divider-strong last:border-b-0">
      <SwipeRow
        approve={
          may.approve
            ? {
                label: [t(round ? 'leaves.approveMove' : 'leaves.approve'), name].join(WORD),
                onAnswer: () => {
                  actions.approve(leave)
                },
              }
            : null
        }
        reject={
          may.reject && !round
            ? {
                label: [t('leaves.reject'), name].join(WORD),
                onAnswer: () => {
                  actions.run(may.asksToDecline ? 'declineAsked' : 'decline', leave)
                },
              }
            : null
        }
        onOpen={() => {
          panel.open(PANEL_IDS.leaves, { entity: leave.id })
        }}
        buttonProps={{ [REQUEST_ATTRIBUTE]: leave.id }}
        className={ROW}
      >
        {() => (
          <>
            {/* The name shows in full; the line under it gives way with "…" when the row narrows. */}
            <span className="text-body font-semibold">{name}</span>
            <span className="truncate text-small text-text-muted tabular-nums">{detail}</span>
          </>
        )}
      </SwipeRow>
    </li>
  )
}

export function RequestRows({ leaves }: { readonly leaves: readonly Leave[] }) {
  const soldiers = useSoldiersWithArchived()
  const types = useLeaveTypes()

  // A name or a type that is still on its way is not written as an unknown one in the meantime.
  if (soldiers.status === 'loading' || types.status === 'loading') return <LoadingNotice />
  const nameOf = personNames(soldiers.status === 'ready' ? soldiers.value : NO_ROWS)
  const typeList = types.status === 'ready' ? types.value : NO_ROWS
  const typeOf = (leave: Leave) => typeList.find((type) => type.id === leave.leave_type_id) ?? null

  return (
    <ul className="flex flex-col">
      {leaves.map((leave) => (
        <RequestRow
          key={leave.id}
          leave={leave}
          name={nameOf(leave.soldier_id)}
          detail={[typeNameOf(typeOf(leave)), leaveDatesText(leave), leaveDaysText(leave)].join(SEPARATOR)}
        />
      ))}
    </ul>
  )
}
