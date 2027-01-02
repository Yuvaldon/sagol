import { t } from '@i18n'
import { useConnection, useTimezone } from '@logic'
import { formatInstant } from '../../patterns/dates'
import { useSideBoard } from '../screens/sideBoard'

// That nothing here is from this moment (D-578): one quiet line in the middle, right above the bottom row, the same on every
// screen. It waits a moment before it shows, so a signal that only blinked says nothing, and goes by itself.

const SEPARATOR = ' · '

/** `dock` is whether the screen has a row at its foot; a board on a phone's side has none (D-565). */
export function ConnectionLine({ dock, onBoard }: { readonly dock: boolean; readonly onBoard: boolean }) {
  const side = useSideBoard()
  const { connected, updatedAt, fromToday, serverDown } = useConnection()
  const timezone = useTimezone()
  if (connected) return null
  // What is from another day says its day too.
  const when = updatedAt === null || timezone === null ? [] : [[t('offline.updated'), formatInstant(updatedAt, timezone, fromToday ? 'time' : 'dayMonthTime')].join('')]
  return (
    <div role="status" className={`enter-late pointer-events-none absolute inset-x-lg flex justify-center ${dock && !(side && onBoard) ? 'over-dock' : 'bottom-sm'}`}>
      <span className="glass-menu truncate rounded-full px-md py-2xs text-small text-text-muted tabular-nums">{[t(serverDown ? 'offline.serverLine' : 'offline.line'), ...when].join(SEPARATOR)}</span>
    </div>
  )
}
