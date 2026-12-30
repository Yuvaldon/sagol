import { FEATURE_IDS } from '@config'
import { useFeature } from '@logic'

/** Whether the drawers of a phone float over its screen, with one height and no grip (D-521): where its new board is on. */
export function useFloats(): boolean {
  return useFeature(FEATURE_IDS.phoneBoard)
}
