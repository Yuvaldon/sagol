import type { NewLeaveDraft } from '@logic'
import { createContext, useContext } from 'react'

// The request that is being written (D-544) stands over both forms of the board's foot, so a phone that is turned while it is
// written keeps its words.

export type WriteRequest = (draft: NewLeaveDraft) => void

export const WriteRequestContext = createContext<WriteRequest>(() => undefined)

export function useWriteRequest(): WriteRequest {
  return useContext(WriteRequestContext)
}
