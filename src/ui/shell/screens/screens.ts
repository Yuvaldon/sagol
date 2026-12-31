import type { AuthIdentity } from '@contracts'
import type { BoardWhoState } from '@logic'
import { createContext, useContext } from 'react'

// The pilot's two screens (D-536): the calendar, which opens at entry for everyone, and the people, for who commands. What
// their parts need of the workspace; NULL where the destinations of before stand.

export interface Screens {
  readonly identity: AuthIdentity
  /** Whose calendar shows, and whether there is a choice. */
  readonly whose: BoardWhoState
  /** Whether the reader may ask for a leave now. */
  readonly requests: boolean
}

export const ScreensContext = createContext<Screens | null>(null)

export function useScreens(): Screens | null {
  return useContext(ScreensContext)
}
