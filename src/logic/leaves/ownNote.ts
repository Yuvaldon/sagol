import type { Leave, LeaveId, LeaveNote } from '@contracts'
import { mayNote } from '@domain'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { usePorts } from '../runtime/context'
import { viewedSoldierOf } from '../session/viewed'
import { useActor } from './workflowHooks'

// What who declined a request writes for themself (D-534). The server answers it to its author alone; who looks at the
// app as another soldier is not offered it at all.

/** Whether the actor may write to themself about a request: they declined it, and it is their own session. */
export function useMayNote(): (leave: Pick<Leave, 'status' | 'reviewed_by'>) => boolean {
  const actor = useActor()
  return useCallback((leave) => actor !== null && viewedSoldierOf(actor) === null && mayNote(leave, actor.soldier_id), [actor])
}

/** The actor's own note on a request; an empty one is none. */
export function useOwnNote(leaveId: LeaveId): Loaded<string> {
  const { data } = usePorts()
  const note: Loaded<LeaveNote | null> = loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveNotes, leaveId],
      queryFn: () => unwrap(data.repositories.leave_notes.mine({ leave_id: leaveId })),
    }),
  )
  return useMemo(() => (note.status === 'ready' ? { status: 'ready', value: note.value?.body ?? '' } : note), [note])
}

export function useSaveOwnNote() {
  const { data } = usePorts()
  return useCommand([QUERY_KEYS.leaveNotes], data.commands.leave_notes.save)
}
