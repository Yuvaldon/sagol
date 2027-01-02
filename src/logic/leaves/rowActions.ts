import type { Leave, LeaveId } from '@contracts'
import { LEAVE_PERMISSIONS, mayAskChange } from '@domain'
import { useCallback, useMemo } from 'react'
import { useMadeHere, useWaitsToBeSent } from '../offline/hooks'
import { checkOn } from '../permissions/checks'
import { useCan } from '../permissions/hooks'
import { usePorts } from '../runtime/context'
import { useToday } from '../session/today'
import { useWaitingMoves } from './move'
import { EDIT_PERMISSION, isEditable, leaveSteps } from './workflow'
import { useMayNote } from './ownNote'
import { useActor } from './workflowHooks'

// What a row of a leave offers whoever looks at it (D-517), the same in every list: the screen asks for the list and
// draws it, and never asks who the person is or what the leave's status is. With nothing to offer, the row does not
// open; where an answer is offered, it may be swiped. Pure first, then the hook.

/**
 * `keepDates`: a move refused, its first dates kept. `withdraw`: a request that waits, taken back. `declineAsked`: a decline
 * by who could not take it back, so it asks first (D-529). `note`: to oneself, on a request one declined (D-534). `askChange`:
 * other days for one's own approved leave; the three after it answer that (D-557).
 */
export type RowAction = 'askChange' | 'withdrawChange' | 'approveChange' | 'declineChange' | 'approve' | 'approveMove' | 'keepDates' | 'decline' | 'declineAsked' | 'edit' | 'askMove' | 'withdraw' | 'cancel' | 'note'

/** What a press on an action does at once, or asks. The note is written in its place (D-534). */
export type RowStep = Exclude<RowAction, 'note'>

export interface RowActionsInput {
  readonly waiting: boolean
  /** The leave is the actor's own. */
  readonly own: boolean
  /** A leave of the round. */
  readonly round: boolean
  /** Whether a waiting leave of the round was moved; NULL until it is known. */
  readonly move: 'moved' | 'still' | null
  /** Other days on an approved leave: whether they may be asked for, and whether they were. */
  readonly change: { readonly may: boolean; readonly asked: boolean }
  /** The actor declined it, and may note to themself why. */
  readonly note: boolean
  readonly may: { readonly approve: boolean; readonly approveChange: boolean; readonly reject: boolean; readonly takeBack: boolean; readonly cancel: boolean; readonly edit: boolean }
}

function answersOf({ round, move, may }: RowActionsInput): RowAction[] {
  if (round && move === 'moved') {
    // Keeping the first dates edits the leave, so it takes that permission too (D-481).
    return may.approve ? ['approveMove', ...(may.edit ? (['keepDates'] as const) : [])] : []
  }
  return [...(may.approve ? (['approve'] as const) : []), ...(may.reject && (!round || move === 'still') ? [may.takeBack ? ('decline' as const) : ('declineAsked' as const)] : [])]
}

/** What ends here: a request while it waits, and a leave once it was approved (D-610). */
export type CancelKind = 'withdraw' | 'cancel'

const cancelKind = (waiting: boolean): CancelKind => (waiting ? 'withdraw' : 'cancel')

export function cancelKindOf(leave: Pick<Leave, 'status'>): CancelKind {
  return cancelKind(leave.status === 'pending')
}

export function rowActions(input: RowActionsInput): readonly RowAction[] {
  const { waiting, own, round, change, note, may } = input
  const answers = waiting ? answersOf(input) : change.asked && may.approveChange ? (['approveChange', 'declineChange'] as const) : []
  // Who decides on another's request answers it; changing it is its owner's.
  if (answers.length > 0 && !own) return answers
  return [
    ...answers,
    // Who may change the leave itself has nothing to ask for.
    ...(change.may && !may.edit ? (['askChange'] as const) : []),
    ...(change.may && change.asked ? (['withdrawChange'] as const) : []),
    ...(may.edit ? [round ? ('askMove' as const) : ('edit' as const)] : []),
    ...(may.cancel ? [cancelKind(waiting)] : []),
    ...(note ? (['note'] as const) : []),
  ]
}

const ANSWERS: ReadonlySet<RowAction> = new Set(['approve', 'approveMove', 'keepDates', 'decline', 'declineAsked', 'approveChange', 'declineChange'])

export function decides(actions: readonly RowAction[]): boolean {
  return actions.some((action) => ANSWERS.has(action))
}

/** Reopening a declined request is a request again (D-063). */
const TAKE_BACK = LEAVE_PERMISSIONS.create

const NOTHING: readonly RowAction[] = []

/**
 * What each of a list's leaves offers the actor now, all asked at once. The soldiers of the leaves are live ones, as a
 * list's are. A hint: the command decides again.
 */
/** What goes on without the server (D-579): the answer to a request, and taking back one that was not sent. */
const WITHOUT_SERVER: ReadonlySet<RowAction> = new Set(['approve', 'decline', 'withdraw', 'cancel'])

const TAKEN_BACK: readonly RowAction[] = ['cancel']

/**
 * What is offered on a leave that still waits on this phone: an answer to it can be taken back in its place, and nothing more; one
 * that was `made` here as approved is its maker's to take back, whatever they may do to one the server holds.
 */
export function whileUnsent(actions: readonly RowAction[], { waiting, made }: { readonly waiting: boolean; readonly made: boolean }): readonly RowAction[] {
  if (waiting) return actions.filter((action) => WITHOUT_SERVER.has(action))
  return made ? TAKEN_BACK : NOTHING
}

export function useRowActions(leaves: readonly Leave[]): (leaveId: LeaveId) => readonly RowAction[] {
  const { time } = usePorts()
  const actor = useActor()
  const today = useToday()
  const moves = useWaitingMoves(leaves)
  const mayNote = useMayNote()
  const unsent = useWaitsToBeSent()
  const made = useMadeHere()
  const asked = useMemo(
    () =>
      leaves.map((leave) => ({
        leave,
        steps: actor === null ? null : leaveSteps(leave, actor.soldier_id, time.now()),
        mayAsk: actor !== null && today !== null && mayAskChange(leave, actor.soldier_id, today),
      })),
    [leaves, actor, time, today],
  )
  const checks = useMemo(() => {
    const all = asked.flatMap(({ leave, steps, mayAsk }) =>
      [...(steps?.values() ?? []), ...(steps?.has('reject') === true || mayAsk ? [TAKE_BACK] : []), ...(leave.asked_change === null ? [] : [LEAVE_PERMISSIONS.approve]), ...(steps !== null && isEditable(leave) ? [EDIT_PERMISSION] : [])].map((permission) =>
        checkOn(permission, leave.soldier_id),
      ),
    )
    // Many leaves of one soldier ask the same: each question once.
    return [...new Map(all.map((check) => [JSON.stringify(check), check])).values()]
  }, [asked])
  const can = useCan(checks)
  const offered = useMemo(
    () =>
      new Map(
        asked.map(({ leave, steps, mayAsk }) => {
          const step = (transition: 'approve' | 'reject' | 'cancel') => {
            const permission = steps?.get(transition)
            return permission !== undefined && can(checkOn(permission, leave.soldier_id))
          }
          const actions = rowActions({
            waiting: leave.status === 'pending',
            own: leave.soldier_id === actor?.soldier_id,
            round: leave.batch_id !== null,
            move: moves === null ? null : moves.has(leave.id) ? 'moved' : 'still',
            change: { may: mayAsk && can(checkOn(LEAVE_PERMISSIONS.create, leave.soldier_id)), asked: leave.asked_change !== null },
            note: mayNote(leave),
            may: {
              approveChange: leave.asked_change !== null && can(checkOn(LEAVE_PERMISSIONS.approve, leave.soldier_id)),
              approve: step('approve'),
              reject: step('reject'),
              takeBack: can(checkOn(TAKE_BACK, leave.soldier_id)),
              cancel: step('cancel'),
              edit: isEditable(leave) && can(checkOn(EDIT_PERMISSION, leave.soldier_id)),
            },
          })
          return [leave.id, unsent(leave.id) ? whileUnsent(actions, { waiting: leave.status === 'pending', made: made(leave.id) }) : actions] as const
        }),
      ),
    [asked, can, moves, actor, mayNote, unsent, made],
  )
  return useCallback((leaveId) => offered.get(leaveId) ?? NOTHING, [offered])
}
