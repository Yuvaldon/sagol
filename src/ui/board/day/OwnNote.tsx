import type { AppError, LeaveId } from '@contracts'
import { t } from '@i18n'
import { useOwnNote, useSaveOwnNote } from '@logic'
import { useState } from 'react'
import { failureKey } from '../../errors/messages'
import { FailureNotice } from '../../patterns/Notices'
import { Button } from '../../primitives/Button'
import { TextAreaField } from '../../primitives/TextAreaField'

// What who declined a request writes for themself (D-534): the note as it stands, and a word that opens it to be written, in
// its own place. An empty one is no note. Whether it is offered at all is the logic's (`useMayNote`).

interface EditorProps {
  readonly id: LeaveId
  readonly body: string
  readonly onDone: () => void
}

function Editor({ id, body, onDone }: EditorProps) {
  const [text, setText] = useState(body)
  const [error, setError] = useState<AppError | null>(null)
  const { run, isPending } = useSaveOwnNote()
  const save = async () => {
    const result = await run({ leave_id: id, body: text })
    if (result.ok) onDone()
    else setError(result.error)
  }
  return (
    <div className="flex flex-col gap-md">
      <TextAreaField labelKey="leaves.ownNoteLabel" name="own-note" value={text} onChange={setText} error={error === null ? null : failureKey(error)} autoFocus />
      <div className="grid grid-cols-2 gap-sm">
        <Button
          variant="tileSolid"
          isDisabled={isPending}
          onPress={() => {
            void save()
          }}
        >
          {t('common.save')}
        </Button>
        <Button variant="tile" onPress={onDone}>
          {t('common.close')}
        </Button>
      </div>
    </div>
  )
}

/** The note opened to be written, once what was written before is read. */
export function OwnNoteEditor({ id, onDone }: Omit<EditorProps, 'body'>) {
  const note = useOwnNote(id)
  if (note.status === 'loading') return null
  if (note.status === 'failed') return <FailureNotice error={note.error} />
  return <Editor id={id} body={note.value} onDone={onDone} />
}

/** In an opened request: the note, and the word that opens it. */
export function OwnNote({ id }: { readonly id: LeaveId }) {
  const note = useOwnNote(id)
  const [writing, setWriting] = useState(false)
  /** Closed again, the word that opened it takes the keyboard back. */
  const [left, setLeft] = useState(false)
  if (writing) {
    return (
      <OwnNoteEditor
        id={id}
        onDone={() => {
          setWriting(false)
          setLeft(true)
        }}
      />
    )
  }
  return (
    <div className="flex flex-col gap-md">
      {/* Named, so it is never read as what the soldier asked. */}
      {note.status !== 'ready' || note.value === '' ? null : (
        <div className="flex flex-col">
          <p className="text-small text-text-muted">{t('leaves.ownNoteLabel')}</p>
          <p className="text-body break-words whitespace-pre-wrap">{note.value}</p>
        </div>
      )}
      <span className="grid">
        <Button
          variant="tile"
          autoFocus={left}
          onPress={() => {
            setWriting(true)
          }}
        >
          {t('leaves.ownNote')}
        </Button>
      </span>
    </div>
  )
}
