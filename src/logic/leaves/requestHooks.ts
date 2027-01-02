import type { AvailabilityRuleId, CalendarDate, CreateLeavesForSoldiersInput, Leave, LeaveType, Result, Soldier, SoldierId } from '@contracts'
import { entersApproved } from '@domain'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { useDeployments, useRotationMembership } from '../deployments/hooks'
import { useLeaveActs } from '../offline/hooks'
import { QUERY_KEYS } from '../queries/client'
import { useSoldiers } from '../roster/hooks'
import { usePorts } from '../runtime/context'
import { useApproveChoice, useMyPreferences } from '../session/preferences'
import { useSession } from '../session/hooks'
import { useToday } from '../session/today'
import { cachedLeaves, restoreLeaves, showLeave } from './cache'
import type { DaySelection } from './calendar'
import { optimisticLeave } from './forms'
import { useLeaveCreation, useLeaveTypeGroups, useLeaveTypes } from './hooks'
import { commonFirst, requestPlan, requestTypes, toRequestInput, type RequestDays, type RequestPlan, type RequestValues, type RoundEndOf } from './request'
import { useRequestRotation } from './rotation'

// What the one request form reads and sends (D-544).

export interface RequestForm {
  readonly today: CalendarDate
  /** Whom a leave can be asked for, by name. */
  readonly soldiers: readonly Soldier[]
  /** The reader asks for themself and for nobody else: the form doesn't ask for whom. */
  readonly selfOnly: boolean
  /** The reader, where they may ask for themself. */
  readonly self: SoldierId | null
  /** What may be asked for, the most common first; the first is chosen until another is. */
  readonly types: readonly LeaveType[]
  readonly roundEndOf: RoundEndOf
  readonly plan: (values: RequestDays) => RequestPlan
  readonly run: (values: RequestValues, plan: RequestPlan, acknowledged: readonly AvailabilityRuleId[]) => Promise<Result<Leave[]>>
  readonly isPending: boolean
}

const NONE: readonly never[] = []

/** Sends it, and shows its leaves at once: a refusal takes them all back, as the command writes all or none (D-115). */
function useSendRequest() {
  const { time } = usePorts()
  const acts = useLeaveActs()
  const session = useSession()
  const client = useQueryClient()
  const actor = session.status === 'ready' && session.value.status === 'linked' ? session.value : null
  return useMutation({
    mutationFn: (input: CreateLeavesForSoldiersInput) => acts.request(input),
    onMutate: async (input) => {
      await client.cancelQueries({ queryKey: QUERY_KEYS.leaves })
      const previous = cachedLeaves(client)
      if (actor !== null) {
        const now = time.now()
        const { as_approved, acknowledged_rule_ids } = input
        for (const leave of input.leaves) showLeave(client, optimisticLeave({ ...leave, as_approved, acknowledged_rule_ids, comment: null }, actor, now))
      }
      return { previous }
    },
    onSettled: async (result, _error, _input, context) => {
      if (result?.ok !== true && context !== undefined) restoreLeaves(client, context.previous)
      await Promise.all([QUERY_KEYS.leaves, QUERY_KEYS.can].map((queryKey) => client.invalidateQueries({ queryKey })))
    },
  })
}

/** The last day each soldier serves in the round that holds the request. */
function useRoundEnd(): RoundEndOf {
  const deployments = useDeployments()
  const membership = useRotationMembership()
  const rotationOf = useRequestRotation()
  return useCallback(
    (soldierId: SoldierId, { start, end }: DaySelection) => {
      if (deployments.status !== 'ready' || membership === null) return null
      const id = rotationOf([soldierId], { start_date: start, end_date: end }).deployment_id
      const rotation = deployments.value.find((one) => one.id === id)
      if (rotation === undefined) return null
      return membership.daysOf(rotation, soldierId).at(-1)?.valid_to ?? rotation.end_date
    },
    [deployments, membership, rotationOf],
  )
}

/** What the form needs; NULL while it is read, and for who may ask for nobody or finds no type to ask for. */
export function useRequestForm(): RequestForm | null {
  const today = useToday()
  const client = useQueryClient()
  const session = useSession()
  const soldiers = useSoldiers()
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const preferences = useMyPreferences()
  const creation = useLeaveCreation(soldiers.status === 'ready' ? soldiers.value : NONE)
  const rotationOf = useRequestRotation()
  const roundEndOf = useRoundEnd()
  const { mutateAsync, isPending } = useSendRequest()
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  const offered = useMemo(() => {
    if (types.status !== 'ready' || groups.status !== 'ready') return NONE
    const read = cachedLeaves(client).flatMap(([, data]): Leave[] => (Array.isArray(data) ? data : []))
    return commonFirst(requestTypes(groups.value, types.value), read)
  }, [types, groups, client])
  // Their own default where it is theirs to choose (D-121); otherwise what they may approve enters approved (D-589).
  const chosen = useApproveChoice()
  const { canApprove } = creation
  const plan = useCallback((values: RequestDays) => requestPlan(values, rotationOf, roundEndOf), [rotationOf, roundEndOf])
  const run = useCallback<RequestForm['run']>(
    (values, planned, acknowledged) => mutateAsync(toRequestInput(values, planned, entersApproved(values.soldier_ids.every(canApprove), chosen), acknowledged)),
    [mutateAsync, chosen, canApprove],
  )
  const settled = today !== null && preferences.status === 'ready' && creation.any && offered.length > 0
  return useMemo(
    () =>
      settled
        ? {
            today,
            soldiers: creation.soldiers,
            selfOnly: creation.selfOnly,
            self: creation.soldiers.some((soldier) => soldier.id === own) ? own : null,
            types: offered,
            roundEndOf,
            plan,
            run,
            isPending,
          }
        : null,
    [settled, today, creation, own, offered, roundEndOf, plan, run, isPending],
  )
}
