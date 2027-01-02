import { AnswerLeaveChangeInput, AskLeaveChangeInput, type AvailabilityRuleId, type DataCommands, type Leave, type LeaveId } from '@contracts'
import { archivedSoldierIssues, planChangeAnswer, planChangeAsk, soldierTarget, type LeaveChangePlan } from '@domain'
import { loadActorScope, requirePermission, type ActorScope } from './actor'
import { updatedBy, type LocalDependencies } from './dependencies'
import { asResult, fail, failValidation, parseInput, parsedRow } from './failure'
import { passRuleGate, requireOpenSoldier, writeLeave } from './leaveCommands'
import { closedRotationOf, leaveRotationCheck } from './leaveRotation'
import { LEAVE_TABLES, visibleLeave } from './leaves'

// A change a soldier asks for on a leave of their own that was approved, and its answer (D-557). Both follow the state
// machine's plan, in the order of D-117: the leave is visible, the permission, the version, the state.

interface ChangeCommand {
  readonly id: LeaveId
  readonly expected_version: number
  readonly acknowledged: readonly AvailabilityRuleId[]
  readonly plan: (leave: Leave, scope: ActorScope) => LeaveChangePlan
}

export function createLeaveChangeCommands(dependencies: LocalDependencies): Pick<DataCommands['leaves'], 'askChange' | 'answerChange'> {
  const { database, changes } = dependencies

  async function run({ id, expected_version, acknowledged, plan: planOf }: ChangeCommand): Promise<Leave> {
    const { leave, written } = await database.transaction('rw', LEAVE_TABLES, async () => {
      const scope = await loadActorScope(dependencies)
      const before = await visibleLeave(database, scope, id)
      const plan = planOf(before, scope)
      if (plan.allowed) for (const permission of plan.permissions) requirePermission(scope, permission, soldierTarget(before.soldier_id))
      if (before.version !== expected_version) return fail({ code: 'stale_version' })
      if (!plan.allowed) return failValidation(plan.issues)
      await requireOpenSoldier(database, before, (soldier) => archivedSoldierIssues(soldier, 'update', []))
      const closed = await closedRotationOf(database, before)
      if (closed.length > 0) return failValidation(closed)

      const after = parsedRow('leaves', { ...before, ...plan.next, ...updatedBy(scope.soldier_id, scope.now, before.version) })
      // The days asked for fit the soldier's days in the rotation, when they are asked and again when they are approved (D-216).
      const days = plan.next.asked_change ?? after
      const moved = days.start_date !== before.start_date || days.end_date !== before.end_date
      const outside = moved ? await leaveRotationCheck(database, scope, { ...after, start_date: days.start_date, end_date: days.end_date }, false) : []
      if (outside.length > 0) return failValidation(outside)

      const gated = await passRuleGate(database, scope, [after], acknowledged)
      const write = { leave: after, before, event: plan.event, changes: plan.changes, acknowledged: gated, comment: null }
      return { leave: after, written: await writeLeave(database, scope, write) }
    })
    changes.publish(written)
    return leave
  }

  return {
    askChange: (raw) =>
      asResult(async () => {
        const { id, expected_version, start_date, end_date } = parseInput(AskLeaveChangeInput, raw)
        return run({
          id,
          expected_version,
          acknowledged: [],
          plan: (leave, scope) => planChangeAsk(leave, { start_date, end_date }, scope.soldier_id, scope.context.clock.today),
        })
      }),
    answerChange: (raw) =>
      asResult(async () => {
        const { id, expected_version, answer, acknowledged_rule_ids } = parseInput(AnswerLeaveChangeInput, raw)
        return run({
          id,
          expected_version,
          acknowledged: acknowledged_rule_ids,
          plan: (leave, scope) => planChangeAnswer(leave, answer, scope.soldier_id, scope.now),
        })
      }),
  }
}
