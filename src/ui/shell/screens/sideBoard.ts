import { useIsSideways } from '../../patterns/media'
import { useBoardView } from '../../board/views'
import { useScreens } from './screens'

/**
 * Whether a phone of the pilot's two screens lies on its side (D-565, D-594): in every view the board is the whole screen then, with no
 * head and no bar, and a rail at its start holds what they had.
 */
export function useSideBoard(): boolean {
  const screens = useScreens()
  const sideways = useIsSideways()
  const { phone } = useBoardView()
  return screens !== null && phone && sideways
}
