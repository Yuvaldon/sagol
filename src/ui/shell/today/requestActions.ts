import type { Leave, LeaveId } from '@contracts'
import type { RowAction } from '@logic'
import { createContext, useContext } from 'react'

// Answering a request that waits (D-467). The answer is given by the screen, not by the row: a request that is
// answered leaves its list at once, and whatever its answer brings (a rule to acknowledge, a refusal, the toast)
// must still have somewhere to show.

export interface RequestActions {
  readonly approve: (leave: Leave) => void
  /**
   * Whatever a row offers (D-517): an answer, a change or a cancelling. `inRow` is a row that shows its own answer for the
   * seconds it can be taken back (D-529); from anywhere else a toast does.
   */
  readonly run: (action: RowAction, leave: Leave, inRow?: boolean) => void
  /** Takes back the answer a row shows. */
  readonly takeBack: (id: LeaveId) => void
  /** Someone is on a row that shows its answer: its time stands still. */
  readonly hold: (id: LeaveId, held: boolean) => void
}

const NOTHING = () => undefined

export const RequestActionsContext = createContext<RequestActions>({ approve: NOTHING, run: NOTHING, takeBack: NOTHING, hold: NOTHING })

export function useRequestActions(): RequestActions {
  return useContext(RequestActionsContext)
}

/** Marks a row's approve button with its request, so the keyboard finds the row that takes its place. */
export const REQUEST_ATTRIBUTE = 'data-request'

/** The control the keyboard returns to when the page of requests closes: the card's title. */
export const REQUESTS_OPENER = 'requests'
