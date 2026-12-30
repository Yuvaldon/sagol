import { TODAY } from '@config'
import { addDays } from '@domain'
import { useMemo } from 'react'
import { dayPartOf, nextMove, type DayPart, type NextMove } from '../leaves/nextMove'
import { useMyDays } from '../leaves/workflowHooks'
import { useSoldiers } from '../roster/hooks'
import { useSession } from '../session/hooks'
import { usePastHour, useToday } from '../session/today'

// The head of "היום" (D-522): the greeting of the hour, whom it greets, and their next move.

/** The part of the day it is now; it turns at its hour with the screen open. NULL while today loads. */
export function useDayPart(): DayPart | null {
  const { morning, noon, evening, night } = TODAY.partsFrom
  const past = [usePastHour(morning), usePastHour(noon), usePastHour(evening), usePastHour(night)]
  if (past.includes(null)) return null
  const last = [morning, noon, evening, night].filter((_, index) => past[index] === true).at(-1)
  return dayPartOf(last ?? 0)
}

/** The first name of whoever looks, by their own record; NULL for who has none, or cannot read it. */
export function useMyFirstName(): string | null {
  const session = useSession()
  const soldiers = useSoldiers()
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  if (own === null || soldiers.status !== 'ready') return null
  return soldiers.value.find((soldier) => soldier.id === own)?.first_name ?? null
}

/** When whoever looks leaves or returns next; NULL while it loads and where nothing is known. */
export function useMyMove(): NextMove | null {
  const today = useToday()
  const days = useMyDays(useMemo(() => (today === null ? null : addDays(today, -1)), [today]), TODAY.moveDays)
  return useMemo(() => (today === null || days?.status !== 'ready' ? null : nextMove(days.value, today)), [today, days])
}
