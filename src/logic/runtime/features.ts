import type { FeatureId } from '@config'
import { usePorts } from './context'

// What this deploy keeps out of sight (D-502). A hidden part has no entry, no card and no door from a link; whether an
// actor may do something is still the permissions' answer, the same in every deploy.

const NONE: readonly FeatureId[] = []

/** Whether this deploy shows the part. */
export function useFeature(id: FeatureId): boolean {
  return !(usePorts().hidden ?? NONE).includes(id)
}
