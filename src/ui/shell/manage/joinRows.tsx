import { PANEL_IDS } from '@config'
import type { AccountLinkRequest } from '@contracts'
import { t } from '@i18n'
import { fullName, usePanel } from '@logic'
import type { ReactNode } from 'react'
import { SwipeRow, type SwipeAnswer } from '../../patterns/SwipeRow'
import { NO_JOIN_ANSWERS, type JoinAnswers } from './joinAnswers'

// A join request's row, on "הצטרפות" and on the card of "היום" (D-493, D-498): a swipe row whose squares follow the
// request's readiness (D-447). A ready request has ✓ and ✕; one to review has ✕ alone; a new soldier's row has its unit
// chip and no squares. ✓ links the request to its one candidate, and the toast offers "פתח כרטיס"; ✕ asks first, naming
// the requester, and has no "ביטול" (D-484). The row opens "זה הוא?", where each request is answered on its own.

const WORD = ' '
const ROW =
  'flex min-h-touch w-full min-w-none cursor-pointer items-center gap-sm py-xs text-start outline-focus -outline-offset-2 data-focus-visible:outline-2'

export function JoinRow({
  request,
  trailing,
  answers = NO_JOIN_ANSWERS,
  inset = true,
}: {
  readonly request: AccountLinkRequest
  readonly trailing?: ReactNode
  readonly answers?: JoinAnswers
  /** The page's rows hold their own side room; a card's rows sit in the card's. */
  readonly inset?: boolean
}) {
  const panel = usePanel()
  const name = fullName(request)
  const end = trailing === undefined || trailing === null ? null : trailing
  const square = (labelKey: 'manage.joins.approve' | 'accountLinks.reject', run: (() => void) | null): SwipeAnswer | null =>
    run === null ? null : { label: [t(labelKey), name].join(WORD), onAnswer: run }
  return (
    <li className="border-b border-divider-strong last:border-b-0">
      <SwipeRow
        approve={square('manage.joins.approve', answers.link)}
        reject={square('accountLinks.reject', answers.reject)}
        onOpen={() => {
          panel.open(PANEL_IDS.accountLinks, { entity: request.id })
        }}
        className={`${ROW} ${inset ? `ps-lg data-hovered:bg-inner ${end === null ? 'pe-lg' : ''}` : ''}`}
        trailing={end === null ? null : <span className={`flex shrink-0 items-center ${inset ? 'pe-lg' : ''}`}>{end}</span>}
      >
        {() => (
          <span className="flex min-w-none flex-1 items-baseline gap-sm">
              <span className="shrink-0 text-body font-semibold">{name}</span>
              {request.claimed_personal_id === null ? null : (
                <span dir="ltr" className="min-w-none truncate text-small text-text-muted tabular-nums">
                  {request.claimed_personal_id}
                </span>
              )}
          </span>
        )}
      </SwipeRow>
    </li>
  )
}
