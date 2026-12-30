import { t } from '@i18n'
import type { AnswerStep, GivenAnswer } from '@logic'
import type { I18nKey } from '@i18n'
import { Button as AriaButton } from 'react-aria-components'
import { useRequestActions } from '../../shell/today/requestActions'

// A request just answered, in its row's own place (D-529): what was answered, and "ביטול" for the few seconds it can be taken
// back. It asks nothing and holds nobody: the next row is answered at once. Its time stands still while a mouse or the
// keyboard is on it.

const DONE: Readonly<Record<AnswerStep, I18nKey>> = { approve: 'leaves.badgeApproved', reject: 'leaves.badgeRejected' }

export function AnsweredRow({ answer, name }: { readonly answer: GivenAnswer; readonly name: string }) {
  const { takeBack, hold } = useRequestActions()
  const { id } = answer.leave
  return (
    <div
      data-answered={answer.step}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') hold(id, true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') hold(id, false)
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) hold(id, true)
      }}
      onBlur={() => {
        hold(id, false)
      }}
      className="flex min-h-action w-full min-w-none items-center gap-md rounded-card bg-surface ps-lg pe-snug py-snug"
    >
      <span className="flex min-w-none flex-1 flex-col">
        <span className="truncate text-heading font-semibold text-text-muted">{name}</span>
        <span className="text-small text-text-muted">{t(DONE[answer.step])}</span>
      </span>
      {answer.now === null ? null : (
        <AriaButton
          onPress={() => {
            takeBack(id)
          }}
          className="inline-flex min-h-touch shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold outline-focus outline-offset-2 data-focus-visible:outline-2"
        >
          {t('common.cancel')}
        </AriaButton>
      )}
    </div>
  )
}
