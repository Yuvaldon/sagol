import type { AppError, Soldier } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, useRefusals, useSoldiersWithArchived, type Refusal } from '@logic'
import { X } from 'lucide-react'
import { failureKey } from '../../errors/messages'
import { leaveDatesText } from '../../modules/leaves/leaveText'
import { IconButton } from '../../primitives/Button'

// What was done with no connection and was not accepted once it was sent (D-579): whose, which days and why, in plain words,
// until it is read. One at a time, the oldest first.

const SEPARATOR = ' · '
const NO_SOLDIERS: readonly Soldier[] = []

/** What the server's word means to who answered a while ago; anything else in its usual words. */
function reasonOf({ code }: AppError, kind: Refusal['kind']): I18nKey | null {
  if (kind === 'answer' && (code === 'stale_version' || code === 'validation_failed')) return 'offline.refused.already'
  if (kind === 'answer' && code === 'not_found') return 'offline.refused.gone'
  return null
}

function titleOf({ kind, leave }: Refusal): I18nKey {
  if (kind === 'request') return 'offline.refused.request'
  return leave.status === 'rejected' ? 'offline.refused.reject' : 'offline.refused.approve'
}

export function RefusalNotice() {
  const { refusals, dismiss } = useRefusals()
  const soldiers = useSoldiersWithArchived()
  const [first] = refusals
  if (first === undefined) return null
  const soldier = (soldiers.status === 'ready' ? soldiers.value : NO_SOLDIERS).find(({ id }) => id === first.leave.soldier_id)
  return (
    <div className="pointer-events-none fixed inset-x-lg top-safe z-10 flex justify-center">
      <div role="alert" className="glass-menu pointer-events-auto flex max-w-drawer min-w-none items-start gap-sm rounded-card py-sm ps-lg pe-xs">
        <p className="flex min-w-none flex-1 flex-col gap-2xs py-sm">
          <span className="text-body font-semibold">{t(titleOf(first))}</span>
          <span className="text-small text-text-muted tabular-nums">{[...(soldier === undefined ? [] : [fullName(soldier)]), leaveDatesText(first.leave)].join(SEPARATOR)}</span>
          <span className="text-small">{t(reasonOf(first.error, first.kind) ?? failureKey(first.error))}</span>
        </p>
        <IconButton
          labelKey="common.close"
          onPress={() => {
            dismiss(first.id)
          }}
        >
          <X aria-hidden size={16} />
        </IconButton>
      </div>
    </div>
  )
}
