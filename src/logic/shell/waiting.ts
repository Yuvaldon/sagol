import { useLinkReviewAccess } from '../accounts/hooks'
import { useLeaveCreation } from '../leaves/hooks'
import { usePendingRequests } from '../leaves/workflowHooks'
import { useSoldiers } from '../roster/hooks'
import { useRotationScope } from '../view-state/rotation'

const NONE: readonly never[] = []

export interface Waiting {
  /** Whether the reader answers the requests of anyone but themself, while a rotation takes requests (D-218). */
  readonly answers: boolean
  /** Whether the reader lets people in. */
  readonly admits: boolean
  /** How many of both wait for them. */
  readonly count: number
}

/** What waits for the reader's answer among the people (D-536): who asks to join, and who asks for a leave. */
export function useWaiting(): Waiting {
  const soldiers = useSoldiers()
  const creation = useLeaveCreation(soldiers.status === 'ready' ? soldiers.value : NONE)
  const { requests } = useRotationScope()
  const pending = usePendingRequests()
  const links = useLinkReviewAccess()
  const answers = creation.approvesOthers && requests
  return {
    answers,
    admits: links.allowed,
    count: (answers && pending.status === 'ready' ? pending.value.length : 0) + (links.allowed ? links.pending : 0),
  }
}
