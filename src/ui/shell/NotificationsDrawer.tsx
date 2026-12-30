import { PANEL_IDS } from '@config'
import { t } from '@i18n'
import { useMyLeavesAccess, useMyUpdates, usePanel, useReadUpdates, useShellPlace, useSoldiersWithArchived, useTimezone, type MyUpdateLine } from '@logic'
import { useEffect } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { StopDrawer } from '../kit/StopDrawer'
import { leaveDatesText, personNames, updateText } from '../modules/leaves/leaveText'
import { formatInstant } from '../patterns/dates'
import { useFloats } from '../patterns/floats'
import { FailureNotice, LoadingNotice } from '../patterns/Notices'

// The notifications drawer of the corner bell (the handoff's shared drawer "notifications", OI-391, D-488): what others
// did on the actor's own requests in the last days (D-352), newest first. What was unread when it opened is bold, and
// opening marks up to the newest line seen; a line opens its leave's card in the drawer's place (D-487). Where the new
// board of a phone is on, the notifications are a page or a window of the bell (D-523), and an address of the drawer leads there.

const SEPARATOR = ' · '

function Line({ line, text, at, unread }: { readonly line: MyUpdateLine; readonly text: string; readonly at: string; readonly unread: boolean }) {
  const panel = usePanel()
  return (
    <AriaButton
      onPress={() => {
        panel.open(PANEL_IDS.leaves, { entity: line.leave.id })
      }}
      className="flex min-h-touch w-full min-w-none cursor-pointer flex-col gap-2xs border-b border-divider px-xs py-sm text-start outline-focus -outline-offset-2 data-focus-visible:outline-2 data-hovered:bg-inner"
    >
      <span className={unread ? 'text-body font-bold' : 'text-body'}>{text}</span>
      <span className="truncate text-small text-text-muted tabular-nums">{[leaveDatesText(line.leave), at].join(SEPARATOR)}</span>
    </AriaButton>
  )
}

function Lines({ lines, newest }: { readonly lines: readonly MyUpdateLine[]; readonly newest: string | null }) {
  const timezone = useTimezone()
  const soldiers = useSoldiersWithArchived()
  const nameOf = personNames(soldiers.status === 'ready' ? soldiers.value : [])
  const isNew = useReadUpdates({ lines, newest })
  if (lines.length === 0) return <p className="text-body text-text-muted">{t('me.notificationsEmpty')}</p>
  return (
    <ul aria-label={t('me.notificationsTitle')} className="flex flex-col">
      {lines.map((line) => (
        <li key={line.update.id}>
          <Line
            line={line}
            text={updateText(line, nameOf)}
            at={timezone === null ? '' : formatInstant(line.update.created_at, timezone)}
            unread={isNew(line)}
          />
        </li>
      ))}
    </ul>
  )
}

export function NotificationsDrawer() {
  const panel = usePanel()
  const updates = useMyUpdates()
  const mine = useMyLeavesAccess()
  const here = panel.panel === PANEL_IDS.notifications
  // The drawer is the bell's: an address that names it for who has no bell is put right, once the answer is in (D-490).
  const stray = here && mine !== null && mine.known && !mine.view
  const { close } = panel
  useEffect(() => {
    if (stray) close()
  }, [stray, close])
  const floats = useFloats()
  const { openNotices } = useShellPlace()
  const moved = here && floats && mine !== null && mine.known && mine.view
  useEffect(() => {
    if (moved) openNotices()
  }, [moved, openNotices])
  if (!here || moved || stray || mine === null || !mine.known) return null
  return (
    <StopDrawer inUrl title={t('me.notificationsTitle')} detail={t('me.notificationsAbout')} onClose={panel.close}>
      {updates === null ? (
        <p className="text-body text-text-muted">{t('me.notificationsEmpty')}</p>
      ) : updates.status === 'failed' ? (
        <FailureNotice error={updates.error} />
      ) : updates.status === 'loading' ? (
        <LoadingNotice />
      ) : (
        <Lines lines={updates.value.lines} newest={updates.value.newest} />
      )}
    </StopDrawer>
  )
}
