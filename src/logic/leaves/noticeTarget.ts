import type { PageId } from '@config'
import type { LeaveId } from '@contracts'
import { useCallback } from 'react'
import { useShellPlace } from '../shell/place'
import type { MyLeaves } from './workflow'
import { useMyLeaves } from './workflowHooks'

// Where a notification leads (D-523): to the leave in the list where it lives, with its row open. A request is in "הבקשות
// שלי", open or in the history; a routine leave of the round is in no list of requests (D-502), and lives in "הסבב שלי".

export type RequestPart = 'open' | 'history'

/** The part of "הבקשות שלי" that holds a leave; NULL when neither does. */
export function requestPart(mine: MyLeaves, id: LeaveId | null): RequestPart | null {
  if (id === null) return null
  if (mine.open.some((leave) => leave.id === id)) return 'open'
  return mine.history.some((leave) => leave.id === id) ? 'history' : null
}

export function noticePage(mine: MyLeaves, id: LeaveId): Extract<PageId, 'my_requests' | 'rotation'> {
  return requestPart(mine, id) === null ? 'rotation' : 'my_requests'
}

/** Opens the leave a notification is about; NULL until the lists are read. */
export function useOpenNotice(): ((id: LeaveId) => void) | null {
  const mine = useMyLeaves()
  const { openNotice } = useShellPlace()
  const groups = mine.status === 'ready' ? mine.value : null
  const open = useCallback(
    (id: LeaveId) => {
      if (groups !== null) openNotice(noticePage(groups, id), id)
    },
    [groups, openNotice],
  )
  return groups === null ? null : open
}
