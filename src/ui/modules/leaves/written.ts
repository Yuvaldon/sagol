import type { NewLeaveDraft, WrittenRequest } from '@logic'
import { createContext, useContext, useMemo, useRef } from 'react'

// What was written of a request on the calendar before its full form was asked for (D-536): the form goes on with it. It is
// kept here and not in the address, which a reason has no place in.

interface Written {
  readonly days: Pick<NewLeaveDraft, 'start_date' | 'end_date'>
  readonly request: WrittenRequest
}

export interface WrittenRequests {
  readonly hold: (written: Written | null) => void
  /** What was written for these very days; NULL for a form opened from anywhere else. */
  readonly of: (draft: NewLeaveDraft | null) => WrittenRequest | null
}

export const WrittenRequestsContext = createContext<WrittenRequests>({ hold: () => undefined, of: () => null })

export function useWrittenRequests(): WrittenRequests {
  return useContext(WrittenRequestsContext)
}

export function useWrittenRequestsScope(): WrittenRequests {
  const held = useRef<Written | null>(null)
  return useMemo(
    () => ({
      hold: (written) => {
        held.current = written
      },
      of: (draft) => {
        const written = held.current
        if (written === null || draft === null) return null
        return draft.start_date === written.days.start_date && draft.end_date === written.days.end_date ? written.request : null
      },
    }),
    [],
  )
}
