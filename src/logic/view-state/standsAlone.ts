import { DEVICE_KEYS } from '@config'
import { useCallback, useState } from 'react'
import { useDeviceFlag } from '../device/hooks'

// Whether the board stands alone (focus mode). Upright it does once it was asked to, and this device keeps it (D-480). On a phone's side it does
// from the start; left there, it stays left until the phone stands up, so the next turn is alone again (D-595).

export interface StandsAlone {
  readonly value: boolean
  readonly set: (alone: boolean) => void
}

export function useStandsAlone(onItsSide: boolean): StandsAlone {
  const { value, set: keep } = useDeviceFlag(DEVICE_KEYS.focusMode)
  const [left, setLeft] = useState(false)
  if (!onItsSide && left) setLeft(false)
  const set = useCallback(
    (alone: boolean) => {
      if (onItsSide) setLeft(!alone)
      else keep(alone)
    },
    [onItsSide, keep],
  )
  return { value: onItsSide ? !left : value, set }
}
