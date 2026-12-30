import type { DeviceKey } from '@config'
import type { SoldierId } from '@contracts'
import { useCallback, useMemo, useState } from 'react'
import { useSession } from '../session/hooks'
import { usePorts } from '../runtime/context'

// A choice remembered on this device for the signed-in soldier (D-197): a convenience of one screen. A value that does
// not read back as its type reads as the default.

export type DeviceLasting = 'local' | 'session'

export interface DeviceFlag {
  readonly value: boolean
  readonly set: (value: boolean) => void
}

export interface DeviceChoice {
  /** What was kept, as it was written; NULL where nothing was. */
  readonly value: string | null
  readonly set: (value: string | null) => void
}

const TRUE = 'true'

/** A choice kept under `key`; held in memory until a soldier is signed in. Its reader checks that it still holds. */
export function useDeviceChoice(key: DeviceKey, lasting: DeviceLasting = 'local'): DeviceChoice {
  const session = useSession()
  return useDeviceChoiceOf(session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null, key, lasting)
}

/** The same, for a soldier named by the caller; NULL holds it in memory. */
export function useDeviceChoiceOf(scope: SoldierId | null, key: DeviceKey, lasting: DeviceLasting = 'local'): DeviceChoice {
  const { device } = usePorts()
  const store = device[lasting]
  // The value written here, so the screen follows at once; NULL reads the store.
  const [written, setWritten] = useState<{ scope: string | null; value: string | null } | null>(null)
  const stored = useMemo(() => (scope === null ? null : store.read(key, scope)), [store, key, scope])
  const value = written !== null && written.scope === scope ? written.value : stored
  const set = useCallback(
    (next: string | null) => {
      setWritten({ scope, value: next })
      if (scope !== null) store.write(key, scope, next)
    },
    [store, key, scope],
  )
  return { value, set }
}

/** A yes or no kept under `key`, off by default; held in memory until a soldier is signed in. */
export function useDeviceFlag(key: DeviceKey, lasting: DeviceLasting = 'local'): DeviceFlag {
  const choice = useDeviceChoice(key, lasting)
  const { set: write } = choice
  const set = useCallback(
    (next: boolean) => {
      write(next ? TRUE : null)
    },
    [write],
  )
  return { value: choice.value === TRUE, set }
}
