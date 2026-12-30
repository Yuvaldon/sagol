import type { Timestamp } from '@contracts'
import { t } from '@i18n'
import { useLeaveTypes, useMyUpdates, useOpenNotice, useReadUpdates, useSoldiersWithArchived, useTimezone, type MyUpdateLine, type MyUpdates } from '@logic'
import type { LucideIcon } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'
import { leaveDatesText, personNames, typeNameOf, updateText } from '../modules/leaves/leaveText'
import { formatInstant } from '../patterns/dates'
import { FailureNotice, LoadingNotice } from '../patterns/Notices'
import { iconOf } from '../theme/icons'

// The notifications of the bell (D-523), the same cards on a phone's page and in a wide screen's window: what someone did
// on a request of the reader's, why the leave is and when, and when it was done. A new one is bold, with a dot. A press
// goes to the request in its own list; where that is, is the logic's.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'
const SUB_ICON = 15
const STROKE = 2.1

interface CardProps {
  readonly text: string
  readonly reason: { readonly Icon: LucideIcon | null; readonly text: string }
  readonly dates: string
  readonly at: string
  readonly fresh: boolean
  readonly onPress: () => void
}

function NoticeCard({ text, reason, dates, at, fresh, onPress }: CardProps) {
  return (
    <AriaButton
      onPress={onPress}
      className={`flex min-h-action w-full min-w-none cursor-pointer items-center gap-md rounded-card bg-surface px-lg py-snug text-start data-hovered:bg-inner data-pressed:bg-board-away ${FOCUS}`}
    >
      <span className="flex min-w-none flex-1 flex-col">
        <span className={`text-heading ${fresh ? 'font-bold' : 'font-medium'}`}>
          {fresh ? <span className="sr-only">{t('me.notificationNew')} </span> : null}
          {text}
        </span>
        <span className="flex min-w-none items-center gap-cozy text-small text-text-muted tabular-nums">
          <span className="flex min-w-none items-center gap-xs">
            {reason.Icon === null ? null : <reason.Icon aria-hidden size={SUB_ICON} strokeWidth={STROKE} className="shrink-0" />}
            <span className="truncate">{reason.text}</span>
          </span>
          <span className="shrink-0">{dates}</span>
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-xs text-small text-text-muted tabular-nums">
        {fresh ? <span aria-hidden className="size-sm rounded-full bg-action-solid" /> : null}
        {at}
      </span>
    </AriaButton>
  )
}

function Cards({ updates, onGo }: { readonly updates: MyUpdates; readonly onGo: () => void }) {
  const isNew = useReadUpdates(updates)
  const timezone = useTimezone()
  const soldiers = useSoldiersWithArchived()
  const types = useLeaveTypes()
  const openNotice = useOpenNotice()
  if (updates.lines.length === 0) return <p className="px-xs text-body text-text-muted">{t('me.notificationsNone')}</p>
  // A name or a type that is still on its way is not written as an unknown one in the meantime.
  if (soldiers.status === 'loading' || types.status === 'loading') return <LoadingNotice />
  const nameOf = personNames(soldiers.status === 'ready' ? soldiers.value : [])
  const typeOf = (line: MyUpdateLine) => (types.status === 'ready' ? (types.value.find((type) => type.id === line.leave.leave_type_id) ?? null) : null)
  const atOf = (at: Timestamp) => (timezone === null ? '' : formatInstant(at, timezone))
  return (
    <ul aria-label={t('me.notificationsTitle')} className="flex flex-col gap-sm">
      {updates.lines.map((line) => {
        const type = typeOf(line)
        return (
          <li key={line.update.id}>
            <NoticeCard
              text={updateText(line, nameOf)}
              reason={{ Icon: iconOf(type?.icon_key ?? null), text: typeNameOf(type) }}
              dates={leaveDatesText(line.leave)}
              at={atOf(line.update.created_at)}
              fresh={isNew(line)}
              onPress={() => {
                openNotice?.(line.leave.id)
                onGo()
              }}
            />
          </li>
        )
      })}
    </ul>
  )
}

/** `onGo` is told that a card led away. */
export function NoticeCards({ onGo }: { readonly onGo: () => void }) {
  const updates = useMyUpdates()
  if (updates === null) return <p className="px-xs text-body text-text-muted">{t('me.notificationsNone')}</p>
  if (updates.status === 'failed') return <FailureNotice error={updates.error} />
  if (updates.status === 'loading') return <LoadingNotice />
  return <Cards updates={updates.value} onGo={onGo} />
}
