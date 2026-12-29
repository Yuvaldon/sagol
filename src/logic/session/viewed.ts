import type { Session, SoldierId } from '@contracts'

/** The soldier an administrator looks at the app as (D-507); NULL for everyone's own session. */
export function viewedSoldierOf(session: Session): SoldierId | null {
  if (session.status !== 'linked' || session.administrator_id === undefined) return null
  return session.administrator_id === session.soldier_id ? null : session.soldier_id
}
