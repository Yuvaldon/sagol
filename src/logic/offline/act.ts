import { AppError, CreateLeavesForSoldiersInput, Leave, Timestamp, TransitionLeaveInput, type LeaveId, type LeaveQuery } from '@contracts'
import { z } from 'zod'
import { listHolds } from '../leaves/cache'

// What was done and waits to be sent (D-579): a request, or the answer to one, with the leave as it shows until the server
// decides. Pure.

const RequestAct = z.object({
  kind: z.literal('request'),
  input: CreateLeavesForSoldiersInput,
  /** The leaves it asks for, as they will stand. */
  shown: z.array(Leave),
})

const AnswerAct = z.object({
  kind: z.literal('answer'),
  input: TransitionLeaveInput,
  /** The leave as it was asked, for who takes the answer back. */
  before: Leave,
  shown: z.array(Leave).length(1),
})

export const WaitingAct = z.object({
  id: z.uuid(),
  /** The signed-in user who did it: it is sent as them, or not at all. */
  user: z.string(),
  at: Timestamp,
  act: z.discriminatedUnion('kind', [RequestAct, AnswerAct]),
  /** It left the phone once: the server may already hold it, whatever became of its answer. */
  tried: z.boolean(),
  /** What the server said no with; NULL while the act waits. It stays until its person read it. */
  refused: AppError.nullable(),
})
export type WaitingAct = z.infer<typeof WaitingAct>

export const waits = (act: WaitingAct): boolean => act.refused === null

/** What a device kept, of who is signed in now, in the order it was done. What this build can't read is left out. */
export function readActs(raw: readonly unknown[], user: string | null): readonly WaitingAct[] {
  return raw
    .flatMap((one) => {
      const act = WaitingAct.safeParse(one)
      return act.success && act.data.user === user ? [act.data] : []
    })
    .sort((left, right) => (left.at < right.at ? -1 : left.at > right.at ? 1 : 0))
}

/** The leaves that show as they will stand, each once, as the last act left it. */
export function shownLeaves(acts: readonly WaitingAct[]): ReadonlyMap<LeaveId, Leave> {
  return new Map(acts.filter(waits).flatMap(({ act }) => act.shown.map((leave): [LeaveId, Leave] => [leave.id, leave])))
}

/** A list as the server answered it, with what still waits to be sent laid over it. */
export function withWaiting(rows: readonly Leave[], query: LeaveQuery, acts: readonly WaitingAct[]): Leave[] {
  const shown = shownLeaves(acts)
  if (shown.size === 0) return [...rows]
  return [...rows.filter((row) => !shown.has(row.id)), ...[...shown.values()].filter((leave) => listHolds(query, leave))]
}
