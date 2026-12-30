import { DEVICE_KEYS } from '@config'
import type { Result, SoldierId } from '@contracts'
import { useCallback } from 'react'
import { useDeviceChoiceOf, type DeviceChoice } from '../device/hooks'
import { usePorts } from '../runtime/context'
import { useSession } from './hooks'
import { viewedSoldierOf } from './viewed'

// Looking at the app as another soldier (D-507), for an administrator, on a deploy that offers it. This only asks: the
// data layer answers every call as that soldier, or refuses.

export interface ViewAs {
  readonly administratorId: SoldierId
  /** The soldier looked as; NULL while the administrator is themself. */
  readonly viewed: SoldierId | null
  /** The commit this app was built from, to say what was looked at; NULL where the build could not tell. */
  readonly version: string | null
  /** Looks as a soldier; a refusal leaves the administrator as they were. */
  start(soldierId: SoldierId): Promise<Result<null>>
  stop(): void
  /** Before a soldier is chosen: the list of them is the administrator's to read, so whoever is looked as is let go. */
  toChoose(): void
}

const DONE: Result<null> = { ok: true, value: null }

/** NULL where it is not offered: another deploy, or anyone who is not an administrator. */
export function useViewAs(): ViewAs | null {
  const { data, viewAs, version = null } = usePorts()
  const session = useSession()
  const start = useCallback(
    async (soldierId: SoldierId): Promise<Result<null>> => {
      if (viewAs === undefined) return DONE
      const before = viewAs.current()
      viewAs.choose(soldierId)
      const answer = await data.session.current()
      if (answer.ok) return DONE
      viewAs.choose(before)
      return answer
    },
    [data, viewAs],
  )
  const stop = useCallback(() => {
    viewAs?.choose(null)
  }, [viewAs])
  if (viewAs === undefined || session.status !== 'ready' || session.value.status !== 'linked') return null
  const { administrator_id } = session.value
  if (administrator_id === undefined) return null
  return { administratorId: administrator_id, viewed: viewedSoldierOf(session.value), version, start, stop, toChoose: stop }
}

/** Where the administrator left the testing tools' button on this device, whomever they look as (D-507). */
export function useTestingToolsPlace(administratorId: SoldierId): DeviceChoice {
  return useDeviceChoiceOf(administratorId, DEVICE_KEYS.testingTools)
}
