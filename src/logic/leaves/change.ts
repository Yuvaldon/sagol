import type { AvailabilityRuleId, ChangeAnswer, Leave, LeaveStatus, Result, SoldierId, Timestamp } from '@contracts'
import { planChangeAnswer, planChangeAsk, waitsForAnswer, type LeaveChangePlan } from '@domain'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { QUERY_KEYS } from '../queries/client'
import { usePorts } from '../runtime/context'
import { useToday } from '../session/today'
import type { LeaveDates } from '../timeline/editing'
import { cachedLeaves, restoreLeaves, showLeave } from './cache'
import { useActor } from './workflowHooks'

// Other days for one's own approved leave, and the answer to them (D-557), between the stored rows and the screens. What
// each step leads to comes from the plan the command follows. Pure first, then the hook.

/** Where a leave stands in a list: one with a change asked for waits, though it is approved on its own days. */
export function standsAs(leave: Pick<Leave, 'status' | 'asked_change'>): LeaveStatus {
  return waitsForAnswer(leave) ? 'pending' : leave.status
}

/** The leave as the step will leave it, shown before the command answers. NULL when the step is refused. */
export function leaveAfterChange(leave: Leave, plan: LeaveChangePlan, actorId: SoldierId, now: Timestamp): Leave | null {
  if (!plan.allowed) return null
  return { ...leave, ...plan.next, updated_at: now, updated_by: actorId, version: leave.version + 1 }
}

type ChangeInput =
  | { readonly kind: 'ask'; readonly leave: Leave; readonly dates: LeaveDates }
  | { readonly kind: 'answer'; readonly leave: Leave; readonly answer: ChangeAnswer; readonly acknowledged: readonly AvailabilityRuleId[] }

const AFTER = [QUERY_KEYS.leaves, QUERY_KEYS.leaveEvents, QUERY_KEYS.can]

/** Both commands, each shown at once and taken back when it is refused (D-119). */
export function useLeaveChange() {
  const { data, time } = usePorts()
  const actor = useActor()
  const today = useToday()
  const client = useQueryClient()
  const planOf = (input: ChangeInput): LeaveChangePlan | null => {
    if (actor === null || today === null) return null
    return input.kind === 'ask'
      ? planChangeAsk(input.leave, input.dates, actor.soldier_id, today)
      : planChangeAnswer(input.leave, input.answer, actor.soldier_id, time.now())
  }
  const mutation = useMutation({
    mutationFn: (input: ChangeInput): Promise<Result<Leave>> => {
      const of = { id: input.leave.id, expected_version: input.leave.version }
      return input.kind === 'ask'
        ? data.commands.leaves.askChange({ ...of, ...input.dates })
        : data.commands.leaves.answerChange({ ...of, answer: input.answer, acknowledged_rule_ids: [...input.acknowledged] })
    },
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: QUERY_KEYS.leaves })
      const previous = cachedLeaves(client)
      const plan = planOf(input)
      const next = plan === null || actor === null ? null : leaveAfterChange(input.leave, plan, actor.soldier_id, time.now())
      if (next !== null) showLeave(client, next)
      return { previous }
    },
    onSettled: async (result, _error, _input, context) => {
      if (result?.ok !== true && context !== undefined) restoreLeaves(client, context.previous)
      await Promise.all(AFTER.map((queryKey) => client.invalidateQueries({ queryKey })))
    },
  })
  return {
    ask: (leave: Leave, dates: LeaveDates) => mutation.mutateAsync({ kind: 'ask', leave, dates }),
    /** `acknowledged` are the soft rules the actor agreed to break, sent again after the dialog (D-047, D-142). */
    answer: (leave: Leave, answer: ChangeAnswer, acknowledged: readonly AvailabilityRuleId[] = []) =>
      mutation.mutateAsync({ kind: 'answer', leave, answer, acknowledged }),
    /** Whether these days may be asked for as they stand. */
    mayAsk: (leave: Leave, dates: LeaveDates) => planOf({ kind: 'ask', leave, dates })?.allowed === true,
    isPending: mutation.isPending,
  }
}
