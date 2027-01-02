import { TWO_SCREENS } from '@config'
import { askedHere, useBoardMark, useNewLeaveFill, useSession, useToday, type AskedHere } from '@logic'
import { useBoardView } from '../../board/views'
import { useShellChrome } from '../chrome'
import { useScreens } from './screens'

/** What a new request starts with from the board in sight; NULL until it is known, and where there are not two screens. */
export function useAskedHere(): AskedHere | null {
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
  return askedHere({ marked, markedDay: mark?.day, first: day, last: lastDay, whose: who === 'me' ? own : person, today })
}
