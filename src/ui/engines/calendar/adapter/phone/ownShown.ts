import type { OwnRest } from '@config'
import type { CalendarDate } from '@contracts'
import type { CalendarEvent, RoundDay } from '@logic'
import { createContext, useContext } from 'react'

// One's own presence on both calendars of the two screens (D-592), and the way from the one to the other: one's own days open from where they
// rest over everyone's into the whole ground of one's own, or close back, and what the calendar that was left wrote goes as the other's comes.

/** What a calendar writes in its days. */
export interface Written {
  readonly events: readonly CalendarEvent[]
  readonly nameOf: (event: CalendarEvent) => string
  readonly declined: boolean
  /** Each in two lines of words. */
  readonly roomy: boolean
}

export interface Own {
  /** The days of the reader's own round over everyone's calendar; NULL on a calendar that has them as its own. */
  readonly days: ReadonlyMap<CalendarDate, RoundDay> | null
  readonly rest: OwnRest
  /** Over the whole of the day, as on one's own calendar. */
  readonly open: boolean
  /** What the calendar that was just left wrote, while its days open or close; NULL at rest. */
  readonly left: Written | null
}

const NOTHING: Own = { days: null, rest: 'strip', open: false, left: null }
export const OwnContext = createContext<Own>(NOTHING)
export const useOwn = (): Own => useContext(OwnContext)

/** A calendar that takes longer than this to come, or comes after another view, does not open from the one before. */
const SOON_MS = 1500

/** Which of the two calendars was in sight last. One for the place where both are drawn. */
export class OwnTurn {
  private last: { readonly open: boolean; readonly written: Written; readonly went: number | null } | null = null

  /** What the other calendar wrote, when this one comes right after it. */
  leftFor = (open: boolean): Written | null => {
    const { last } = this
    if (last === null || last.open === open) return null
    return last.went === null || performance.now() - last.went < SOON_MS ? last.written : null
  }

  /** This calendar is in sight, until what comes back is called. */
  shows = (open: boolean, written: Written): (() => void) => {
    const mine = { open, written, went: null }
    this.last = mine
    return () => {
      if (this.last === mine) this.last = { ...mine, went: performance.now() }
    }
  }
}

export const OwnTurnContext = createContext<OwnTurn | null>(null)
