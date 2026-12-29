import type { SoldierId } from '@contracts'
import { t } from '@i18n'
import { useArchiveSoldiers, useSoldiers } from '@logic'
import { SmallDialog } from '../../patterns/Dialogs'
import { useNotices } from '../notices'

// "העברה לארכיון" of the chosen soldiers (D-505): one question for all of them, each archived by their own command. The
// toast says how many went; a refusal is said for the first soldier it stopped, and the others still go. Each comes back
// from the archive of "חיילים", as one archived from their card does (D-371).

const WORD = ' '

/** `onClose` gets the soldiers the command refused, to keep them chosen; NULL when the dialog was let go. */
export function ArchiveManyDialog({ soldierIds, onClose }: { readonly soldierIds: readonly SoldierId[]; readonly onClose: (refused: readonly SoldierId[] | null) => void }) {
  const soldiers = useSoldiers()
  const archive = useArchiveSoldiers()
  const notices = useNotices()

  const submit = async () => {
    if (soldiers.status !== 'ready') return
    const result = await archive.run(soldiers.value.filter((soldier) => soldierIds.includes(soldier.id)))
    if (!result.ok) {
      onClose([...soldierIds])
      notices.fail(result.error)
      return
    }
    const answers = [...result.value]
    const refused = answers.flatMap(([soldierId, answer]) => (answer.ok ? [] : [soldierId]))
    const firstRefusal = answers.find(([, answer]) => !answer.ok)?.[1]
    onClose(refused)
    notices.report(
      [String(answers.length - refused.length), t('manage.archive.manyDone')].join(WORD),
      firstRefusal === undefined || firstRefusal.ok ? null : firstRefusal.error,
    )
  }

  return (
    <SmallDialog
      role="alertdialog"
      titleKey="manage.archive.manyTitle"
      hintKey="manage.archive.manyBody"
      confirmKey="manage.archive.confirm"
      tone="danger"
      isPending={archive.isPending || soldiers.status !== 'ready'}
      onCancel={() => {
        onClose(null)
      }}
      onConfirm={() => {
        void submit()
      }}
    >
      <p className="text-body font-semibold tabular-nums">{[String(soldierIds.length), t('manage.people.count')].join(WORD)}</p>
    </SmallDialog>
  )
}
