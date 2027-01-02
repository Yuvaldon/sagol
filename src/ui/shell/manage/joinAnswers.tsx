import { PANEL_IDS } from '@config'
import { LinkReadiness, type AccountLinkRequest } from '@contracts'
import { t } from '@i18n'
import { fullName, useLinkReviewCommands, usePanel, type JoinEntry, type LinkReview } from '@logic'
import { useState } from 'react'
import { SmallDialog } from '../../patterns/Dialogs'
import { useNotices } from '../notices'

// What the squares of a join request's row give (D-493, D-498), on "הצטרפות" and on the card of "היום".

const WORD = ' '

/** What the squares of a row give: none for a row that is answered only in its drawer. */
export interface JoinAnswers {
  readonly link: (() => void) | null
  readonly reject: (() => void) | null
}

export const NO_JOIN_ANSWERS: JoinAnswers = { link: null, reject: null }

/** The squares' answers (OI-402): a link with its toast and "פתח כרטיס", and a rejection asked first. */
export function useJoinAnswers() {
  const panel = usePanel()
  const notices = useNotices()
  const commands = useLinkReviewCommands()
  const [rejecting, setRejecting] = useState<AccountLinkRequest | null>(null)
  const answer = (request: AccountLinkRequest, review: LinkReview, done: (answered: AccountLinkRequest) => void) => {
    void commands.run({ request, review }).then((result) => {
      setRejecting(null)
      if (!result.ok) {
        notices.fail(result.error)
        return
      }
      done(result.value)
    })
  }
  /** An approval, with its toast and "פתח כרטיס". */
  const review = (request: AccountLinkRequest, given: LinkReview) => {
    answer(request, given, (answered) => {
      const soldierId = answered.resolved_soldier_id
      notices.say(
        [fullName(request), t('manage.joins.linked')].join(WORD),
        soldierId === null
          ? undefined
          : {
              labelKey: 'manage.joins.openCard',
              run: () => {
                panel.open(PANEL_IDS.soldiers, { entity: soldierId })
              },
            },
      )
    })
  }
  const answersOf = (entry: JoinEntry): JoinAnswers => {
    const { request, assessment } = entry
    // A new soldier's row waits for its unit chip, and is answered by "אישור N" or its drawer.
    if (assessment.readiness === LinkReadiness.enum.no_match) return NO_JOIN_ANSWERS
    const [only] = assessment.candidates
    return {
      link:
        assessment.readiness === LinkReadiness.enum.ready && only !== undefined && assessment.candidates.length === 1
          ? () => {
              review(request, { kind: 'link', soldierId: only.soldier_id })
            }
          : null,
      reject: () => {
        setRejecting(request)
      },
    }
  }
  const dialog =
    rejecting === null ? null : (
      <SmallDialog
        role="alertdialog"
        titleKey="accountLinks.rejectTitle"
        hintKey="accountLinks.rejectHint"
        confirmKey="accountLinks.rejectConfirm"
        tone="danger"
        isPending={commands.isPending}
        onCancel={() => {
          setRejecting(null)
        }}
        onConfirm={() => {
          answer(rejecting, { kind: 'reject' }, () => {
            notices.say([t('manage.joins.rejected'), fullName(rejecting)].join(WORD))
          })
        }}
      >
        <p className="text-body font-semibold">{fullName(rejecting)}</p>
      </SmallDialog>
    )
  return { answersOf, review, askReject: setRejecting, isPending: commands.isPending, dialog }
}
