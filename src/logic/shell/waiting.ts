import { TWO_SCREENS, type PeopleListId } from '@config'
import { useLinkReviewAccess } from '../accounts/hooks'
import { useLeaveCreation } from '../leaves/hooks'
import { usePendingRequests } from '../leaves/workflowHooks'
import { useSoldiers } from '../roster/hooks'
import { useRotationScope } from '../view-state/rotation'
import { listInSight, useShellPlace } from './place'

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

export interface PeopleLists {
  /** The lists the reader has, in the order of their titles. */
  readonly lists: readonly PeopleListId[]
  readonly shown: PeopleListId
  readonly waiting: number
  show(list: PeopleListId): void
}

/** The two lists of the people's screen (D-540): what waits comes first, for who answers anyone, and then everyone. */
export function usePeopleLists(): PeopleLists {
  const { page, openList } = useShellPlace()
  const { answers, admits, count } = useWaiting()
  const lists = TWO_SCREENS.lists.filter((list) => list !== TWO_SCREENS.list || answers || admits)
  return { lists, shown: listInSight(page, lists), waiting: count, show: openList }
}
