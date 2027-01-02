import { OUTBOX } from '@config'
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
  /** Sends what waited since the app was last open, and follows who is signed in, until it is stopped. */
  readonly start: () => Unsubscribe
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
const UNREACHED: Result<never> = { ok: false, error: { code: 'unavailable' } }
/** The server did not decide: it was not reached, or could not say who asks. The act stands as it was. */
const isUndecided = (result: Sent): boolean => !result.ok && (result.error.code === 'unavailable' || result.error.code === 'unauthenticated')

export function createOutbox({ ports, actor, onSettled, onUndone }: OutboxDependencies): Outbox {
  const { data, auth, time, viewAs, connection, outbox: kept } = ports
  const commands = data.commands.leaves
  const user = (): string | null => auth.current()?.auth_user_id ?? null
  const isViewing = () => (viewAs?.current() ?? null) !== null
  const listeners = new Set<() => void>()
  let whose = user()
  let acts = readActs(kept.kept, whose)
  /** The acts on their way now, each with the moment it is answered; while there is one, nothing that waited is sent. */
  const onTheWay = new Map<string, Promise<unknown>>()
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
  /** What this phone holds, of who is signed in now: another window may have sent it, taken it back or added to it. */
  async function readAgain(): Promise<void> {
    const before = acts
    const stored = await kept.read()
    // What happened here meanwhile is newer than what was read.
    if (stored === null || acts !== before) return
    const held = readActs(stored, user()).filter(({ id }) => !onTheWay.has(id))
    const next = [...before.filter(({ id }) => onTheWay.has(id)), ...held]
    if (JSON.stringify(next) !== JSON.stringify(before)) change(next)
  }
  /** Another person signed in, here or in another window: what the one before did is not theirs to see or to send. */
  function onIdentity(): void {
    if (user() === whose) return
    whose = user()
    change([])
    void readAgain()
  }

  const send = ({ act }: WaitingAct): Promise<Sent> => (act.kind === 'request' ? commands.createForSoldiers(act.input) : commands.transition(act.input))

  /** An act on its way, known as such until `work` is over. */
  function track<T>(id: string, work: Promise<T>): Promise<T> {
    onTheWay.set(id, work)
    void work.finally(() => {
      if (onTheWay.get(id) === work) onTheWay.delete(id)
    })
    return work
  }

  /** Whether the server already holds what the act asked for: an answer that was lost on its way back, not a refusal. */
  async function landed({ act }: WaitingAct): Promise<boolean | null> {
    const [shown] = act.shown
    if (shown === undefined) return false
    const stored = await data.repositories.leaves.get(shown.id)
    if (!stored.ok) return isUndecided(stored) ? null : false
    return act.kind === 'request' || (stored.value.status === shown.status && stored.value.reviewed_by === shown.reviewed_by)
  }

  /** What an answer does to an act; FALSE when the rest has to wait. */
  async function settle(act: WaitingAct, result: Sent): Promise<boolean> {
    if (isUndecided(result)) return false
    const refusal: AppError | null = result.ok ? null : result.error
    const stands = refusal === null ? true : await landed(act)
    if (stands === null) return false
    if (stands) drop(act.id)
    else put({ ...act, refused: refusal })
    return true
  }

  function askLater(): void {
    // The server itself did not decide, though there is a connection: once more, a little later.
    if (!connection.current() || again !== null) return
    again = setTimeout(() => {
      again = null
      void flush()
    }, OUTBOX.againMs)
  }

  let flushing: Promise<void> | null = null
  /** One round at a time; whoever asks meanwhile waits for the one under way. */
  function flush(): Promise<void> {
    flushing ??= sendWaiting().finally(() => {
      flushing = null
    })
    return flushing
  }

  async function sendWaiting(): Promise<void> {
    let settled = false
    await Promise.all(onTheWay.values())
    // Whoever looks as another soldier would send them as that soldier (D-507): they wait until the looking is over.
    while (connection.current() && !isViewing()) {
      await readAgain()
      const next = acts.find(waits)
      if (next === undefined || next.user !== user()) break
      const act = { ...next, tried: true }
      put(act)
      if (!(await track(act.id, send(act).then((answer) => settle(act, answer))))) {
        askLater()
        break
      }
      settled = true
    }
    if (settled) onSettled()
  }

  async function deliver(act: WaitingAct): Promise<Sent | typeof LATE> {
    if (!connection.current() || acts.some(waits)) {
      put(act)
      void flush()
      return LATE
    }
    const tried = { ...act, tried: true }
    // Kept before it is sent: an app that is closed on the way still knows of it. It shows as waiting only once it is late.
    void kept.keep(tried.id, tried)
    const answer = track(tried.id, send(tried))
    const first = await Promise.race([answer, new Promise<typeof LATE>((late) => setTimeout(late, OUTBOX.patienceMs, LATE))])
    if (first !== LATE) {
      if (!isUndecided(first) || connection.current()) {
        void kept.drop(tried.id)
        return first
      }
      put(tried)
      return LATE
    }
    put(tried)
    void track(tried.id, answer.then((late) => settle(tried, late))).then((went) => {
      if (!went) {
        askLater()
        return
      }
      onSettled()
      void flush()
    })
    return LATE
  }

  const wrap = (act: WaitingAct['act']): WaitingAct | null => {
    const who = user()
    return who === null ? null : { id: crypto.randomUUID(), user: who, at: time.now(), act, tried: false, refused: null }
  }

  /** The act that still waits on this phone and made the leave what the step would take back. */
  function undoable(leave: Leave, transition: TransitionLeaveInput['transition']): WaitingAct | undefined {
    const kind = transition === 'reopen' ? 'answer' : transition === 'cancel' ? 'request' : null
    return acts.find((waiting) => waits(waiting) && waiting.act.kind === kind && waiting.act.shown.some(({ id }) => id === leave.id))
  }

  /** Takes back what never left the phone. */
  function undo(leave: Leave, waiting: WaitingAct): Leave {
    const { act } = waiting
    if (act.kind === 'answer') {
      drop(waiting.id)
      onUndone(leave.id, act.before)
      return act.before
    }
    const shown = act.shown.filter(({ id }) => id !== leave.id)
    if (shown.length === 0) drop(waiting.id)
    else put({ ...waiting, act: { ...act, shown, input: { ...act.input, leaves: act.input.leaves.filter(({ id }) => id !== leave.id) } } })
    onUndone(leave.id, null)
    return { ...leave, status: 'cancelled' }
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
      const undone = undoable(leave, input.transition)
      if (undone?.tried === false) return { ok: true, value: undo(leave, undone) }
      if (undone !== undefined) {
        // The server may already hold it: what became of it comes first, and only then is it taken back there.
        await flush()
        if (undoable(leave, input.transition) !== undefined) return UNREACHED
      }
      const by = actor()
      const answers = input.transition === 'approve' || input.transition === 'reject'
      const shown = by === null || !answers ? null : leaveAfterStep(leave, input.transition, by.soldier_id, time.now())
      const act = shown === null || isViewing() ? null : wrap({ kind: 'answer', input, before: leave, shown: [shown] })
      if (act === null || shown === null) {
        // What is on its way may be this leave's own: the server hears them in the order they were done.
        await Promise.all(onTheWay.values())
        return commands.transition(input)
      }
      const answer = await deliver(act)
      if (answer === LATE) return { ok: true, value: shown }
      return answer.ok && !Array.isArray(answer.value) ? { ok: true, value: answer.value } : answer.ok ? { ok: true, value: shown } : answer
    },
    flush,
    dismiss: drop,
    start() {
      const stopAuth = auth.subscribe(onIdentity)
      void flush()
      return () => {
        stopAuth()
        if (again !== null) clearTimeout(again)
        again = null
      }
    },
  }
}
