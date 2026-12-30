import { DEVICE_KEYS, ROW_SIZES, RowSize } from '@config'
import { useCallback } from 'react'
import { useDeviceChoice } from '../device/hooks'

// The height of a row on a phone's timeline (D-511, G7): one of three, kept on this device, dense until another is chosen.

export function useRowSize(): { readonly size: RowSize; readonly set: (size: RowSize) => void } {
  const { value, set: write } = useDeviceChoice(DEVICE_KEYS.rowSize)
  const parsed = RowSize.safeParse(value)
  const set = useCallback(
    (next: RowSize) => {
      write(next)
    },
    [write],
  )
  return { size: parsed.success ? parsed.data : ROW_SIZES[0], set }
}
