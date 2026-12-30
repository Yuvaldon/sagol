import type { AvailabilityRuleId, Leave, Result } from '@contracts'
import { useCallback, useState } from 'react'
import { usePorts } from '../runtime/context'
import { leaveMoveOf } from './move'
import { movedLeaveValues } from '../timeline/editing'
import { useEditLeave, useLeaveTransition } from './workflowHooks'

/**
 * A move of the round refused (D-481): its first dates back from its history, then the approval, two steps the actor may
 * take, in one press. It reads the leave as it is stored each time, so when a rule stops it between the two and the
 * actor goes on, only the step that is left is taken.
 */
export function useKeepRoundDates() {
  const { data } = usePorts()
  const edit = useEditLeave()
  const transition = useLeaveTransition()
  const [isPending, setPending] = useState(false)
  const { run: change } = edit
  const { run: step } = transition
  const run = useCallback(
    async (leave: Leave, acknowledged: readonly AvailabilityRuleId[] = []): Promise<Result<Leave>> => {
      setPending(true)
      try {
        const stored = await data.repositories.leaves.get(leave.id)
        if (!stored.ok) return stored
        const events = await data.repositories.leave_events.list({ leave_ids: [leave.id], after_seq: 0 })
        if (!events.ok) return events
        const move = leaveMoveOf(stored.value, events.value)
        const back = move === null ? stored : await change(stored.value, movedLeaveValues(stored.value, move.from), acknowledged)
        return back.ok && back.value.status === 'pending' ? await step(back.value, 'approve', '', acknowledged) : back
      } finally {
        setPending(false)
      }
    },
    [data, change, step],
  )
  return { run, isPending }
}
