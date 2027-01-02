import { t } from '@i18n'
import { useMayNote, useWaitsToBeSent, type AnswerStep, type GivenAnswer } from '@logic'
import type { I18nKey } from '@i18n'
import { Button as AriaButton } from 'react-aria-components'
import { useEffect, useState } from 'react'
import { useRequestActions } from '../../shell/today/requestActions'
import { OwnNoteEditor } from './OwnNote'

// A request just answered, in its row's own place (D-529): what was answered, and "ביטול" for the few seconds it can be taken
// back. It asks nothing and holds nobody: the next row is answered at once. Its time stands still while a mouse or the
// keyboard is on it. After a decline a second word opens a note to oneself, under the row, and the time stands still for as
// long as it is open (D-534).

const DONE: Readonly<Record<AnswerStep, I18nKey>> = { approve: 'leaves.badgeApproved', reject: 'leaves.badgeRejected' }

const SEPARATOR = ' · '

const WORD = 'inline-flex min-h-touch shrink-0 cursor-pointer items-center rounded-full bg-inner px-lg text-body font-semibold outline-focus outline-offset-2 data-focus-visible:outline-2'

export function AnsweredRow({ answer, name }: { readonly answer: GivenAnswer; readonly name: string }) {
  const { takeBack, hold } = useRequestActions()
  const { id } = answer.leave
  const mayNote = useMayNote()
  const unsent = useWaitsToBeSent()(id)
  const [writing, setWriting] = useState(false)
  /** The note closed again: the word that opened it takes the keyboard back. */
  const [left, setLeft] = useState(false)
  useEffect(() => {
    if (!writing) return undefined
    hold(id, true)
    return () => {
      hold(id, false)
    }
  }, [writing, hold, id])
  /** Leaving the row starts its time again, but not while the note is open. */
  const release = () => {
    if (!writing) hold(id, false)
  }
  return (
    <div
      data-answered={answer.step}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') hold(id, true)
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') release()
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) hold(id, true)
      }}
      onBlur={release}
      className="flex w-full min-w-none flex-col rounded-card bg-surface"
    >
      <div className="flex min-h-action w-full min-w-none items-center gap-sm ps-lg pe-snug py-snug">
        <span className="flex min-w-none flex-1 flex-col">
          <span className="truncate text-heading font-semibold text-text-muted">{name}</span>
          <span className="text-small text-text-muted">{[t(DONE[answer.step]), ...(unsent ? [t('offline.later')] : [])].join(SEPARATOR)}</span>
        </span>
        {answer.now === null || writing ? null : (
          <>
            {/* A note is kept on the server alone. */}
            {mayNote(answer.now) && !unsent ? (
              <AriaButton
                autoFocus={left}
                onPress={() => {
                  setWriting(true)
                }}
                className={WORD}
              >
                {t('leaves.ownNote')}
              </AriaButton>
            ) : null}
            <AriaButton
              onPress={() => {
                takeBack(id)
              }}
              className={WORD}
            >
              {t('common.cancel')}
            </AriaButton>
          </>
        )}
      </div>
      {writing ? (
        <div className="px-lg pb-lg">
          <OwnNoteEditor
            id={id}
            onDone={() => {
              setWriting(false)
              setLeft(true)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
