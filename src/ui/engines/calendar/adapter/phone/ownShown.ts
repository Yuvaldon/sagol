import type { OwnRest } from '@config'
import type { CalendarDate } from '@contracts'
import type { CalendarEvent, RoundDay } from '@logic'
import { createContext, useContext } from 'react'

export interface Written {
  readonly events: readonly CalendarEvent[]
  readonly nameOf: (event: CalendarEvent) => string
  readonly declined: boolean
  readonly roomy: boolean
}

export interface Own {
  readonly days: ReadonlyMap<CalendarDate, RoundDay> | null
  readonly rest: OwnRest
  readonly open: boolean
  /** The calendar has just been switched: what it came from, while it rolls. */
  readonly left: Written | null
}

const NOTHING: Own = { days: null, rest: 'strip', open: false, left: null }
export const OwnContext = createContext<Own>(NOTHING)
export const useOwn = (): Own => useContext(OwnContext)
