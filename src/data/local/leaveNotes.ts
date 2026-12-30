import { OwnLeaveNoteQuery, SaveLeaveNoteInput, type DataCommands, type DataRepositories, type LeaveId, type SoldierId, type TableName } from '@contracts'
import { mayNote } from '@domain'
import { loadActorScope } from './actor'
import type { LocalDependencies } from './dependencies'
import { asResult, fail, parseInput, parsedRow } from './failure'
import { visibleLeave } from './leaves'
import { requireOwnSession } from './session'
import { POLICY_TABLES } from './snapshot'
import { tableOf, type Store } from './store'

// What who declined a request writes for themself (D-534). The rows are the actor's own, like their preferences: no
// permission opens them, so nobody else is ever answered with one, an administrator included, and who looks as another
// soldier is refused. Nothing is published either: another's phone would hear that somebody wrote, and only the author's
// own screen shows it.

const NOTE_TABLES: readonly TableName[] = [...POLICY_TABLES, 'leaves', 'leave_notes']

async function ownNote(database: Store, leaveId: LeaveId, authorId: SoldierId) {
  const rows = await tableOf(database, 'leave_notes').where('leave_id').equals(leaveId).toArray()
  return rows.find((row) => row.author_id === authorId)
}

export function createLeaveNoteRepository(dependencies: LocalDependencies): DataRepositories['leave_notes'] {
  const { database } = dependencies
  return {
    mine: (raw) =>
      asResult(() => {
        const query = parseInput(OwnLeaveNoteQuery, raw)
        return database.transaction('r', NOTE_TABLES, async () => {
          await requireOwnSession(dependencies)
          const scope = await loadActorScope(dependencies)
          const leave = await visibleLeave(database, scope, query.leave_id)
          const stored = await ownNote(database, leave.id, scope.soldier_id)
          return stored === undefined ? null : parsedRow('leave_notes', stored)
        })
      }),
  }
}

export function createLeaveNoteCommands(dependencies: LocalDependencies): DataCommands['leave_notes'] {
  const { database } = dependencies
  return {
    save: (raw) =>
      asResult(() => {
        const input = parseInput(SaveLeaveNoteInput, raw)
        return database.transaction('rw', NOTE_TABLES, async () => {
          await requireOwnSession(dependencies)
          const scope = await loadActorScope(dependencies)
          const leave = await visibleLeave(database, scope, input.leave_id)
          if (!mayNote(leave, scope.soldier_id)) return fail({ code: 'forbidden' })
          const table = tableOf(database, 'leave_notes')
          const stored = await ownNote(database, leave.id, scope.soldier_id)
          if (input.body === '') {
            if (stored !== undefined) await table.bulkDelete([stored.id])
            return null
          }
          const note = parsedRow('leave_notes', {
            id: stored?.id ?? crypto.randomUUID(),
            organization_id: scope.organization_id,
            leave_id: leave.id,
            author_id: scope.soldier_id,
            body: input.body,
            updated_at: scope.now,
          })
          await table.put(note)
          return note
        })
      }),
  }
}
