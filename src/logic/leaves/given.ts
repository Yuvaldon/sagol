import type { CalendarDate, Leave, LeaveId } from '@contracts'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'

// The answers just given (D-529). An approval or a decline is stored at once, with no question before it, and for a few
// seconds its row stays where it was and offers to take it back. So the lists around it show the request as it was asked
// until then, and what the answer changes comes with the end of those seconds.

export type AnswerStep = 'approve' | 'reject'

export interface GivenAnswer {
  /** The request as it was asked. */
  readonly leave: Leave
  readonly step: AnswerStep
  /** The leave as the answer left it; NULL while the answer is on its way. */
  readonly now: Leave | null
  /** Someone is on it: its time stands still. */
  readonly held: boolean
}

type Given = ReadonlyMap<LeaveId, GivenAnswer>

const NONE: Given = new Map()

const GivenContext = createContext<Given>(NONE)

/** Tells the lists under it which answers can still be taken back. */
export const GivenAnswersProvider = GivenContext.Provider

/** The answers that can still be taken back, for the lists of the screen. */
export function useGivenAnswers(): Given {
  return useContext(GivenContext)
}

export interface AnswersGiven {
  readonly given: Given
  /** An answer was pressed. */
  readonly give: (leave: Leave, step: AnswerStep) => void
  /** It is stored: this is the leave now. */
  readonly stand: (now: Leave) => void
  readonly hold: (id: LeaveId, held: boolean) => void
  /** Its time is up, it was refused, or it was taken back. */
  readonly settle: (id: LeaveId) => void
}

export function useAnswersGiven(): AnswersGiven {
  const [given, setGiven] = useState<Given>(NONE)
  const change = useCallback((id: LeaveId, next: (answer: GivenAnswer) => GivenAnswer) => {
    setGiven((all) => {
      const answer = all.get(id)
      return answer === undefined ? all : new Map(all).set(id, next(answer))
    })
  }, [])
  const give = useCallback((leave: Leave, step: AnswerStep) => {
    setGiven((all) => new Map(all).set(leave.id, { leave, step, now: null, held: false }))
  }, [])
  const stand = useCallback(
    (now: Leave) => {
      change(now.id, (answer) => ({ ...answer, now }))
    },
    [change],
  )
  const hold = useCallback(
    (id: LeaveId, held: boolean) => {
      change(id, (answer) => ({ ...answer, held }))
    },
    [change],
  )
  const settle = useCallback((id: LeaveId) => {
    setGiven((all) => {
      if (!all.has(id)) return all
      const rest = new Map(all)
      rest.delete(id)
      return rest
    })
  }, [])
  return useMemo(() => ({ given, give, stand, hold, settle }), [given, give, stand, hold, settle])
}

/** A list's leaves with every answer that can still be taken back as it was asked. `within` is the days the list holds. */
export function withAsked(leaves: readonly Leave[], given: Given, within: { readonly from: CalendarDate; readonly to: CalendarDate } | null): readonly Leave[] {
  if (given.size === 0) return leaves
  const there = new Set(leaves.map((leave) => leave.id))
  const missing = [...given.values()].flatMap(({ leave }) =>
    there.has(leave.id) || (within !== null && (leave.start_date > within.to || leave.end_date < within.from)) ? [] : [leave],
  )
  return [...leaves.map((leave) => given.get(leave.id)?.leave ?? leave), ...missing]
}
