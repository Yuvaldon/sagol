import { OUTBOX, REMOTE } from '@config'
import type {
  AppError,
  CreateLeavesForSoldiersInput,
  Leave,
  LeaveId,
  OrganizationId,
  Result,
  SoldierId,
  TransitionLeaveInput,
  Unsubscribe,
} from '@contracts'
import { optimisticLeave } from '../leaves/forms'
import { leaveAfterStep } from '../leaves/workflow'
import type { LogicPorts } from '../ports'
import { readActs, waits, type WaitingAct } from './act'

// The acts that don't wait for a connection (D-579): a new request, and an approval or a decline. Each shows at once. With a
// connection it is the server's, as every act is; without one, or when the answer is long in coming, it is kept on the phone
// and sent in its turn. The server decides then, by the rules of that moment, and a refusal is kept until it was read.

export interface Actor {
  readonly soldier_id: SoldierId
  readonly organization_id: OrganizationId
}

export interface Outbox {
  /** What waits, and what was refused and not read yet, in the order it was done. */
  readonly acts: () => readonly WaitingAct[]
  readonly subscribe: (listener: () => void) => Unsubscribe
  readonly request: (input: CreateLeavesForSoldiersInput) => Promise<Result<Leave[]>>
  /** A step on a leave as it showed. Steps other than an answer go to the server alone, unless they undo what still waits. */
  readonly step: (leave: Leave, input: TransitionLeaveInput) => Promise<Result<Leave>>
  /** Sends what waits, in order, if there is a connection. */
  readonly flush: () => Promise<void>
  /** Its person read the refusal. */
  readonly dismiss: (id: string) => void
  readonly stop: () => void
}

export interface OutboxDependencies {
  readonly ports: Pick<LogicPorts, 'data' | 'auth' | 'time' | 'viewAs'> & Required<Pick<LogicPorts, 'connection' | 'outbox'>>
  /** Who acts, as the session last answered. */
  readonly actor: () => Actor | null
  /** An act left the phone, refused or not: what the server holds is to be read again. */
  readonly onSettled: () => void
  /** An act that waited was taken back: the leave as it stood before it, or NULL for one that was never stored. */
  readonly onUndone: (id: LeaveId, before: Leave | null) => void
}

type Sent = Result<Leave | Leave[]>
const LATE = 'late'
const isUnavailable = (result: Sent): boolean => !result.ok && result.error.code === 'unavailable'

export function createOutbox({ ports, actor, onSettled, onUndone }: OutboxDependencies): Outbox {
  const { data, auth, time, viewAs, connection, outbox: kept } = ports
  const commands = data.commands.leaves
  const user = (): string | null => auth.current()?.auth_user_id ?? null
  const listeners = new Set<() => void>()
  let acts = readActs(kept.kept, user())
  /** The act on its way now; while there is one, nothing else is sent. */
  let sending: { readonly id: string; readonly done: Promise<void> } | null = null
  let again: ReturnType<typeof setTimeout> | null = null

  function change(next: readonly WaitingAct[]): void {
    acts = next
    for (const listener of [...listeners]) listener()
  }
  function put(act: WaitingAct): void {
    change(acts.some(({ id }) => id === act.id) ? acts.map((one) => (one.id === act.id ? act : one)) : [...acts, act])
    void kept.keep(act.id, act)
  }
  function drop(id: string): void {
    change(acts.filter((act) => act.id !== id))
    void kept.drop(id)
  }

  const send = ({ act }: WaitingAct): Promise<Sent> => (act.kind === 'request' ? commands.createForSoldiers(act.input) : commands.transition(act.input))

  /** Whether the server already holds what the act asked for: an answer that was lost on its way back, not a refusal. */
  async function landed({ act }: WaitingAct): Promise<boolean | null> {
    const [shown] = act.shown
    if (shown === undefined) return false
    const stored = await data.repositories.leaves.get(shown.id)
    if (!stored.ok) return isUnavailable(stored) ? null : false
    return act.kind === 'request' || (stored.value.status === shown.status && stored.value.reviewed_by === shown.reviewed_by)
  }

  /** What an answer does to an act; FALSE when the rest has to wait. */
  async function settle(act: WaitingAct, result: Sent): Promise<boolean> {
    if (isUnavailable(result)) return false
    const refusal: AppError | null = result.ok ? null : result.error
    const stands = refusal === null ? true : await landed(act)
    if (stands === null) return false
    if (stands) drop(act.id)
    else put({ ...act, refused: refusal })
    return true
  }

  function askLater(): void {
    // The server itself doesn't answer, though there is a connection: once more, a little later.
    if (!connection.current() || again !== null) return
    again = setTimeout(() => {
      again = null
      void flush()
    }, REMOTE.askAgainMs)
  }

  async function flush(): Promise<void> {
    let settled = false
    while (sending === null && connection.current()) {
      const next = acts.find(waits)
      if (next?.user !== user() || next === undefined) break
      const went = await sendOne(next, send(next))
      if (!went) break
      settled = true
    }
    if (settled) onSettled()
  }

  /** One act on its way: nothing else goes until it is answered. */
  async function sendOne(act: WaitingAct, answer: Promise<Sent>): Promise<boolean> {
    let free: () => void = () => undefined
    sending = { id: act.id, done: new Promise((done) => (free = done)) }
    try {
      const went = await settle(act, await answer)
      if (!went) askLater()
      return went
    } finally {
      sending = null
      free()
    }
  }

  async function deliver(act: WaitingAct): Promise<Sent | typeof LATE> {
    if (!connection.current() || acts.some(waits)) {
      put(act)
      void flush()
      return LATE
    }
    const answer = send(act)
    const first = await Promise.race([answer, new Promise<typeof LATE>((late) => setTimeout(late, OUTBOX.patienceMs, LATE))])
    if (first !== LATE) {
      if (!isUnavailable(first) || connection.current()) return first
      put(act)
      return LATE
    }
    put(act)
    void sendOne(act, answer).then((went) => {
      if (!went) return
      onSettled()
      void flush()
    })
    return LATE
  }

  const isViewing = () => (viewAs?.current() ?? null) !== null
  const wrap = (act: WaitingAct['act']): WaitingAct | null => {
    const who = user()
    return who === null ? null : { id: crypto.randomUUID(), user: who, at: time.now(), act, refused: null }
  }

  /** Takes back what still waits and was not sent; NULL when there is nothing of the kind. */
  function undo(leave: Leave, transition: TransitionLeaveInput['transition']): Leave | null {
    for (const waiting of acts) {
      if (!waits(waiting) || waiting.id === sending?.id || !waiting.act.shown.some(({ id }) => id === leave.id)) continue
      const { act } = waiting
      if (act.kind === 'answer' && transition === 'reopen') {
        drop(waiting.id)
        onUndone(leave.id, act.before)
        return act.before
      }
      if (act.kind === 'request' && transition === 'cancel') {
        const shown = act.shown.filter(({ id }) => id !== leave.id)
        if (shown.length === 0) drop(waiting.id)
        else put({ ...waiting, act: { ...act, shown, input: { ...act.input, leaves: act.input.leaves.filter(({ id }) => id !== leave.id) } } })
        onUndone(leave.id, null)
        return { ...leave, status: 'cancelled' }
      }
    }
    return null
  }

  return {
    acts: () => acts,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async request(input) {
      const by = actor()
      const { as_approved, acknowledged_rule_ids } = input
      const shown = by === null ? [] : input.leaves.map((leave) => optimisticLeave({ ...leave, as_approved, acknowledged_rule_ids, comment: null }, by, time.now()))
      const act = by === null || isViewing() ? null : wrap({ kind: 'request', input, shown })
      if (act === null) return commands.createForSoldiers(input)
      const answer = await deliver(act)
      return answer === LATE ? { ok: true, value: shown } : answer.ok ? { ok: true, value: [answer.value].flat() } : answer
    },
    async step(leave, input) {
      const undone = undo(leave, input.transition)
      if (undone !== null) return { ok: true, value: undone }
      const by = actor()
      const answers = input.transition === 'approve' || input.transition === 'reject'
      const shown = by === null || !answers ? null : leaveAfterStep(leave, input.transition, by.soldier_id, time.now())
      const act = shown === null || isViewing() ? null : wrap({ kind: 'answer', input, before: leave, shown: [shown] })
      if (act === null || shown === null) {
        // What is on its way may be this leave's own: the server hears them in the order they were done.
        await sending?.done
        return commands.transition(input)
      }
      const answer = await deliver(act)
      if (answer === LATE) return { ok: true, value: shown }
      return answer.ok && !Array.isArray(answer.value) ? { ok: true, value: answer.value } : answer.ok ? { ok: true, value: shown } : answer
    },
    flush,
    dismiss: drop,
    stop() {
      if (again !== null) clearTimeout(again)
      again = null
    },
  }
}
