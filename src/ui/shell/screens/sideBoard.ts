import { useIsSideways } from '../../patterns/media'
import { useBoardView } from '../../board/views'
import { useScreens } from './screens'

/**
 * Whether a phone of the pilot's two screens lies on its side over the calendar or the timeline (D-565): the board is the whole
 * screen then, with no head and no bar, and one circle holds what they had.
 */
export function useSideBoard(): boolean {
  const screens = useScreens()
  const sideways = useIsSideways()
  const { phone } = useBoardView()
  return screens !== null && phone && sideways
}

/** A sketch, for pictures only: on its side the focus was left, so the head and the bar are back around the same board. */
export function useSideFrame(): boolean {
  const side = useSideBoard()
  return side && Reflect.get(globalThis, 'sketchOutOfFocus') !== true
}
