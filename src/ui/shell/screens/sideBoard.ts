import { useIsSideways } from '../../patterns/media'
import { useBoardView } from '../../board/views'
import { useFocusMode } from '../focusMode'
import { useScreens } from './screens'

/** Whether a phone of the pilot's two screens lies on its side over the board (D-565): a day stands beside it there and never over it. */
export function useSideBoard(): boolean {
  const screens = useScreens()
  const sideways = useIsSideways()
  const { phone } = useBoardView()
  return screens !== null && phone && sideways
}

/**
 * Whether it also stands alone there, as it does until it is asked for its head and its bar (D-594, D-595): a rail at its start holds what
 * they had.
 */
export function useSideRail(): boolean {
  const side = useSideBoard()
  return useFocusMode().on && side
}
