import type { Leave, SoldierId } from '@contracts'

/** Who declined a request may note to themself why, for as long as it stands declined by them (D-534). */
export function mayNote(leave: Pick<Leave, 'status' | 'reviewed_by'>, actorId: SoldierId): boolean {
  return leave.status === 'rejected' && leave.reviewed_by === actorId
}
