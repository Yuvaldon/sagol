import type { AppError, CreateLeavesForSoldiersInput, Leave, LeaveId, Result, Timestamp, TransitionLeaveInput } from '@contracts'
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import { todayIn } from '@domain'
import { usePorts } from '../runtime/context'
import { useTimezone, useToday } from '../session/today'
import { shownLeaves, waits, type WaitingAct } from './act'
import type { Outbox } from './outbox'

// What the screens know of the connection (D-578) and of what waits to be sent (D-579).

export interface Offline {
  readonly outbox: Outbox | null
  /** When what the phone opened on was true; NULL when it opened on nothing. */
  readonly openedOn: Timestamp | null
}

export const OfflineContext = createContext<Offline>({ outbox: null, openedOn: null })

const never = () => () => undefined
const always = () => true
const NO_ACTS: readonly WaitingAct[] = []
const none = () => NO_ACTS

export interface ConnectionShown {
  readonly connected: boolean
  /** With no connection: when what shows was last true. */
  readonly updatedAt: Timestamp | null
  /** Whether that was today. */
  readonly fromToday: boolean
  /** The phone has a network, and the server does not answer. */
  readonly serverDown: boolean
}

export function useConnection(): ConnectionShown {
  const { connection } = usePorts()
  const { openedOn } = useContext(OfflineContext)
  const connected = useSyncExternalStore(connection?.subscribe ?? never, connection?.current ?? always)
  const timezone = useTimezone()
  const today = useToday()
  const updatedAt = connected ? null : (connection?.heardAt() ?? openedOn)
  return { connected, updatedAt, serverDown: connection?.serverDown() ?? false, fromToday: updatedAt !== null && timezone !== null && todayIn(timezone, updatedAt) === today }
}

function useActs(): readonly WaitingAct[] {
  const { outbox } = useContext(OfflineContext)
  return useSyncExternalStore(outbox?.subscribe ?? never, outbox?.acts ?? none)
}

/** Whether what a leave shows still waits on this phone to be sent. */
export function useWaitsToBeSent(): (id: LeaveId) => boolean {
  const acts = useActs()
  const shown = useMemo(() => shownLeaves(acts), [acts])
  return useCallback((id) => shown.has(id), [shown])
}

/** Whether a leave was asked for on this phone and was not sent yet. */
export function useMadeHere(): (id: LeaveId) => boolean {
  const acts = useActs()
  const made = useMemo(() => new Set(acts.filter(waits).flatMap(({ act }) => (act.kind === 'request' ? act.shown.map(({ id }) => id) : []))), [acts])
  return useCallback((id) => made.has(id), [made])
}

/** The same, asked at the moment an act has answered. */
export function useWaitsNow(): (ids: readonly LeaveId[]) => boolean {
  const { outbox } = useContext(OfflineContext)
  return useCallback(
    (ids) => {
      const shown = shownLeaves(outbox?.acts() ?? NO_ACTS)
      return ids.some((id) => shown.has(id))
    },
    [outbox],
  )
}

/** How many acts would be lost with what this phone keeps. */
export function useUnsent(): number {
  return useActs().filter(({ refused }) => refused === null).length
}

export interface Refusal {
  readonly id: string
  readonly kind: WaitingAct['act']['kind']
  /** The first of the leaves it was about: the one to name. */
  readonly leave: Leave
  readonly error: AppError
}

/** What was sent when the connection came back and the server refused, until it was read: the oldest first. */
export function useRefusals(): { readonly refusals: readonly Refusal[]; readonly dismiss: (id: string) => void } {
  const { outbox } = useContext(OfflineContext)
  const acts = useActs()
  const refusals = useMemo(
    () =>
      acts.flatMap(({ id, act, refused }): Refusal[] => {
        const [leave] = act.shown
        return refused === null || leave === undefined ? [] : [{ id, kind: act.kind, leave, error: refused }]
      }),
    [acts],
  )
  const dismiss = useCallback(
    (id: string) => {
      outbox?.dismiss(id)
    },
    [outbox],
  )
  return useMemo(() => ({ refusals, dismiss }), [refusals, dismiss])
}

export interface LeaveActs {
  readonly request: (input: CreateLeavesForSoldiersInput) => Promise<Result<Leave[]>>
  /** A step on a leave as it shows. */
  readonly step: (leave: Leave, input: TransitionLeaveInput) => Promise<Result<Leave>>
}

/** The acts that go on without a connection (D-579), through the phone's outbox where there is one. */
export function useLeaveActs(): LeaveActs {
  const { data } = usePorts()
  const { outbox } = useContext(OfflineContext)
  return useMemo(
    () =>
      outbox ?? {
        request: (input) => data.commands.leaves.createForSoldiers(input),
        step: (_leave, input) => data.commands.leaves.transition(input),
      },
    [data, outbox],
  )
}
