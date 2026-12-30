import type { Session, SoldierId } from '@contracts'
import { useSyncExternalStore } from 'react'
import { usePorts } from '../runtime/context'

/** The soldier an administrator looks at the app as (D-507); NULL for everyone's own session. */
export function viewedSoldierOf(session: Session): SoldierId | null {
  if (session.status !== 'linked' || session.administrator_id === undefined) return null
  return session.administrator_id === session.soldier_id ? null : session.soldier_id
}

const nobody = () => null
const never = () => () => undefined

/** Whether this tab looks at the app as another soldier (D-507): what belongs to the person at the browser waits then. */
export function useIsViewing(): boolean {
  const { viewAs } = usePorts()
  return useSyncExternalStore(viewAs?.subscribe ?? never, viewAs?.current ?? nobody) !== null
}
