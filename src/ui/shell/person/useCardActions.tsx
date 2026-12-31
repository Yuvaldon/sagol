import type { AppError, Soldier, SoldierAccount } from '@contracts'
import { t } from '@i18n'
import { fullName, useRevokeLink, useRevokeLinkHints, useRosterPermissions, useSoldierAccounts, useSoldierCommands, useUnits } from '@logic'
import { Archive, Unlink } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { RowAction } from '../../patterns/ActionMenu'
import { SmallDialog } from '../../patterns/Dialogs'
import { FailureNotice } from '../../patterns/Notices'
import { restoreFailureKey } from '../../patterns/restoreFailure'
import { useNotices } from '../notices'

const WORD = ' '
const NO_ROWS: readonly never[] = []

type Asking = { readonly kind: 'archive' } | { readonly kind: 'unlink'; readonly account: SoldierAccount }

/** "⋯" of a person: unlinking the account, and archiving last (D-461). Each asks first, by name. */
export function useCardActions(soldier: Soldier, onArchived: () => void) {
  const notices = useNotices()
  const units = useUnits()
  const roster = useRosterPermissions([soldier], units.status === 'ready' ? units.value : NO_ROWS)
  const commands = useSoldierCommands()
  const accounts = useSoldierAccounts()
  const live = useMemo(
    () => (accounts.status === 'ready' ? accounts.value.filter((account) => account.soldier_id === soldier.id && account.revoked_at === null) : NO_ROWS),
    [accounts, soldier.id],
  )
  const canRevoke = useRevokeLinkHints(live)
  const revoke = useRevokeLink()
  const [asking, setAsking] = useState<Asking | null>(null)
  // A refusal shows in the card: the drawer stands over the toast.
  const [failure, setFailure] = useState<AppError | null>(null)
  const [account] = live.filter(canRevoke)
  const actions: RowAction[] = [
    ...(account === undefined
      ? []
      : [
          {
            id: 'unlink',
            labelKey: 'accountLinks.unlink' as const,
            icon: <Unlink aria-hidden size={14} />,
            onAction: () => {
              setAsking({ kind: 'unlink', account })
            },
          },
        ]),
    ...(roster.archive(soldier)
      ? [
          {
            id: 'archive',
            labelKey: 'manage.archive.move' as const,
            icon: <Archive aria-hidden size={14} />,
            tone: 'danger' as const,
            onAction: () => {
              setAsking({ kind: 'archive' })
            },
          },
        ]
      : []),
  ]
  const name = fullName(soldier)
  const dialog =
    asking === null ? null : asking.kind === 'archive' ? (
      <SmallDialog
        role="alertdialog"
        titleKey="manage.archive.soldierTitle"
        hintKey="soldiers.archiveBody"
        confirmKey="manage.archive.confirm"
        tone="danger"
        isPending={commands.archive.isPending}
        onCancel={() => {
          setAsking(null)
        }}
        onConfirm={() => {
          void commands.archive.run(soldier).then((result) => {
            setAsking(null)
            if (!result.ok) {
              setFailure(result.error)
              return
            }
            onArchived()
            notices.say([name, t('manage.archive.done')].join(WORD), {
              labelKey: 'common.cancel',
              run: () => {
                void commands.restore.run(result.value).then((restored) => {
                  if (!restored.ok) notices.fail(restored.error, restoreFailureKey(restored.error))
                })
              },
            })
          })
        }}
      >
        <p className="text-body font-semibold">{name}</p>
      </SmallDialog>
    ) : (
      <SmallDialog
        role="alertdialog"
        titleKey="accountLinks.unlinkTitle"
        hintKey="accountLinks.unlinkHint"
        confirmKey="accountLinks.unlinkConfirm"
        tone="danger"
        isPending={revoke.isPending}
        onCancel={() => {
          setAsking(null)
        }}
        onConfirm={() => {
          void revoke.run(asking.account).then((result) => {
            setAsking(null)
            if (!result.ok) setFailure(result.error)
          })
        }}
      >
        <p className="text-body font-semibold">{name}</p>
      </SmallDialog>
    )
  return {
    actions,
    dialog: (
      <>
        {dialog}
        {failure === null ? null : <FailureNotice error={failure} />}
      </>
    ),
  }
}
