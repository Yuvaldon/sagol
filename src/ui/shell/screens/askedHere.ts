import { TWO_SCREENS } from '@config'
import { askedDays, useBoardMark, useNewLeaveFill, useSession, useToday } from '@logic'
import { useBoardView } from '../../board/views'
import { useShellChrome } from '../chrome'
import type { AddCapsuleProps } from './AddCapsule'
import { useScreens } from './screens'

/** What a new request starts with from the board in sight: the days and the soldier marked on it, or the chosen day and whose calendar it is. */
export function useAskedHere(): Pick<AddCapsuleProps, 'marked' | 'days' | 'draft'> | null {
  const screens = useScreens()
  const session = useSession()
  const { day, lastDay } = useShellChrome()
  const { view } = useBoardView()
  const marked = useNewLeaveFill(TWO_SCREENS.home, view)
  const { mark } = useBoardMark()
  const today = useToday()
  if (today === null || screens === null) return null
  const { who, person } = screens.whose
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  const whose = who === 'me' ? own : person
  // A soldier marked with no day is asked for on the day in sight, as anyone is; a marked day stays the day, whoever is away on it.
  const days = marked?.start_date !== undefined && marked.end_date !== undefined ? { start_date: marked.start_date, end_date: marked.end_date } : askedDays(day ?? mark?.day ?? null, lastDay, today)
  return { marked: marked?.soldier_id, days, draft: { ...(whose === null ? {} : { soldier_id: whose }), ...marked, ...days } }
}
