import { DEVICE_KEYS, OWN_RESTS, OwnRest } from '@config'
import { useCallback } from 'react'
import { useDeviceChoice } from '../device/hooks'

// Where one's own presence rests on everyone's calendar (D-592): one of three, kept on this device, the strip until another is chosen.

export function useOwnRest(): { readonly rest: OwnRest; readonly set: (rest: OwnRest) => void } {
  const { value, set: write } = useDeviceChoice(DEVICE_KEYS.ownRest)
  const parsed = OwnRest.safeParse(value)
  const set = useCallback(
    (next: OwnRest) => {
      write(next)
    },
    [write],
  )
  return { rest: parsed.success ? parsed.data : OWN_RESTS[0], set }
}
