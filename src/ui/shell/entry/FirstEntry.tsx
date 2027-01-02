import { ENTRY, PERSONAL_ID_DIGITS } from '@config'
import type { AccountLinkRequest, AppError, AuthIdentity, OnboardingState } from '@contracts'
import { t } from '@i18n'
import {
  entryClaim,
  entryIssues,
  invitedClaim,
  nameToGreet,
  personalIdTyped,
  proposedFullName,
  useCancelLinkRequest,
  useRequestLink,
  useSignOut,
  type FirstEntryValues,
  type LinkRequestValues,
} from '@logic'
import { Pencil, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button as AriaButton, Input } from 'react-aria-components'
import { errorKey } from '../../errors/messages'
import { reducedMotion } from '../../patterns/pointer'
import { Button, IconButton } from '../../primitives/Button'
import { EntryStage } from './EntryStage'

// What one who signed in and is not yet of the unit sees (D-548): their name, one question, and then the app itself, or the word
// that a commander has the request. Nothing here says whether anything matched (D-005).

const WORD = ' '
const X_ICON = 22
const PENCIL = 15
const SLOTS = Array.from({ length: PERSONAL_ID_DIGITS }, (_, index) => index)
const beat = (index: number): CSSProperties & Record<'--rise', string> => ({ '--rise': `${String(index * ENTRY.beatMs)}ms` })

/** The time the emblem takes to its new place; none of it where the reader asked for less motion. */
function settled(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, reducedMotion() ? 0 : ENTRY.settleMs)
  })
}

function OtherAccount() {
  const { signOut, isPending } = useSignOut()
  return (
    <div className="entry-corner entry-rise text-text-muted">
      <IconButton
        labelKey="entry.otherAccount"
        isDisabled={isPending}
        onPress={() => {
          void signOut()
        }}
      >
        <X aria-hidden size={X_ICON} />
      </IconButton>
    </div>
  )
}

interface NameProps {
  readonly value: string
  readonly editing: boolean
  readonly missing: boolean
  readonly onEdit: () => void
  readonly onChange: (value: string) => void
  readonly onDone: () => void
}

/** The name as the account says it, and the same place to write it in. */
function Name({ value, editing, missing, onEdit, onChange, onDone }: NameProps) {
  const field = useRef<HTMLInputElement>(null)
  const asked = useRef(false)
  useEffect(() => {
    if (editing && asked.current) field.current?.focus()
  }, [editing])
  if (!editing) {
    return (
      <AriaButton
        aria-label={[t('entry.editName'), value].join(WORD)}
        onPress={() => {
          asked.current = true
          onEdit()
        }}
        className="inline-flex min-h-touch cursor-pointer items-center gap-sm rounded-full px-md text-input text-text-muted outline-focus data-focus-visible:outline-2"
      >
        {value}
        <Pencil aria-hidden size={PENCIL} />
      </AriaButton>
    )
  }
  return (
    <div className="flex flex-col items-center gap-xs">
      <Input
        ref={field}
        aria-label={t('entry.fullName')}
        placeholder={t('entry.fullName')}
        autoComplete="name"
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
        onBlur={onDone}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        className="h-touch w-list rounded-full bg-entry-slot px-lg text-center text-input outline-focus placeholder:text-text-muted data-focused:outline-2"
      />
      {missing ? (
        <p role="alert" className="text-label text-status-rejected">
          {t('entry.bothNames')}
        </p>
      ) : null}
    </div>
  )
}

/** Seven places for seven digits, and one field over them all. */
function PersonalId({ value, onChange }: { readonly value: string; readonly onChange: (value: string) => void }) {
  return (
    <div dir="ltr" className="group relative flex justify-center gap-sm">
      {SLOTS.map((index) => (
        <span
          key={index}
          aria-hidden
          {...(value[index] === undefined ? {} : { 'data-filled': '' })}
          className={`entry-slot flex items-center justify-center text-title font-semibold tabular-nums ${index === Math.min(value.length, PERSONAL_ID_DIGITS - 1) ? 'outline-focus -outline-offset-2 group-focus-within:outline-2' : ''}`}
        >
          {value[index] ?? ''}
        </span>
      ))}
      <Input
        aria-label={t('entry.personalId')}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => {
          onChange(personalIdTyped(event.target.value))
        }}
        // Its text is not seen, so neither is its caret: a press anywhere writes on from the last digit.
        onSelect={(event) => {
          const { value: text, selectionStart } = event.currentTarget
          if (selectionStart !== text.length) event.currentTarget.setSelectionRange(text.length, text.length)
        }}
        className="absolute inset-none size-full cursor-pointer text-input opacity-0"
      />
    </div>
  )
}

interface AskProps {
  readonly values: FirstEntryValues
  readonly rejected: boolean
  readonly failure: AppError | null
  readonly onChange: (values: FirstEntryValues) => void
  readonly onSend: (values: FirstEntryValues) => void
}

function Ask({ values, rejected, failure, onChange, onSend }: AskProps) {
  const named = !entryIssues(values).includes('full_name')
  const [editing, setEditing] = useState(!named)
  const [missing, setMissing] = useState(false)
  // While the name is written the greeting keeps the last whole one, and does not change under the eye.
  const [greeted, setGreeted] = useState(() => nameToGreet(values.full_name))
  const goOn = (next: FirstEntryValues) => {
    const issues = entryIssues(next)
    if (issues.length === 0) onSend(next)
    else if (issues.length === 1 && issues[0] === 'full_name') {
      setEditing(true)
      setMissing(true)
    }
  }
  return (
    <section className="entry-words flex flex-col items-center text-center">
      <h1 className="entry-rise max-w-full truncate text-greeting font-bold" style={beat(0)}>
        {greeted === null ? t('entry.hi') : [t('entry.hi'), greeted].join(WORD)}
      </h1>
      <div className="entry-rise" style={beat(1)}>
        <Name
          value={values.full_name}
          editing={editing}
          missing={missing}
          onEdit={() => {
            setEditing(true)
          }}
          onChange={(full_name) => {
            setMissing(false)
            onChange({ ...values, full_name })
          }}
          onDone={() => {
            if (!named) return
            setEditing(false)
            setGreeted(nameToGreet(values.full_name))
            goOn(values)
          }}
        />
      </div>
      {rejected ? (
        <p role="status" className="entry-rise pt-sm text-body text-text-muted" style={beat(1)}>
          {t('entry.rejected')}
        </p>
      ) : null}
      <div className="entry-rise flex flex-col items-center gap-md pt-xl" style={beat(2)}>
        <p className="text-heading">{t('entry.askPersonalId')}</p>
        <PersonalId
          value={values.personal_id}
          onChange={(personal_id) => {
            const next = { ...values, personal_id }
            onChange(next)
            if (personal_id !== values.personal_id) goOn(next)
          }}
        />
        {failure === null ? null : (
          <>
            <p role="alert" className="text-label text-status-rejected">
              {t(errorKey(failure))}
            </p>
            <Button
              onPress={() => {
                goOn(values)
              }}
            >
              {t('failure.retry')}
            </Button>
          </>
        )}
      </div>
    </section>
  )
}

function Waiting({ request, onFailure, failure }: { readonly request: AccountLinkRequest; readonly failure: AppError | null; readonly onFailure: (failure: AppError | null) => void }) {
  const cancel = useCancelLinkRequest()
  return (
    <>
      <div role="status" className="entry-words entry-rise flex flex-col gap-sm text-center">
        <h1 className="text-title font-bold">{t('entry.waitingTitle')}</h1>
        <p className="text-heading text-text-muted">{t('entry.waitingBody')}</p>
      </div>
      <div className="entry-foot entry-rise flex flex-col items-center gap-sm" style={beat(1)}>
        {failure === null ? null : (
          <p role="alert" className="text-label text-status-rejected">
            {t(errorKey(failure))}
          </p>
        )}
        <AriaButton
          isDisabled={cancel.isPending}
          onPress={() => {
            onFailure(null)
            void cancel.run(request).then((result) => {
              if (!result.ok) onFailure(result.error)
            })
          }}
          className="inline-flex min-h-touch cursor-pointer items-center rounded-full px-lg text-body text-text-muted outline-focus data-focus-visible:outline-2"
        >
          {t('linkRequest.withdraw')}
        </AriaButton>
      </div>
    </>
  )
}

/** `state` is NULL until it is read: the emblem stands alone. */
export function FirstEntry({ identity, state }: { readonly identity: AuthIdentity; readonly state: OnboardingState | null }) {
  const request = useRequestLink()
  const [values, setValues] = useState<FirstEntryValues>(() => ({ full_name: proposedFullName(identity.display_name), personal_id: '' }))
  const [failure, setFailure] = useState<AppError | null>(null)
  /** The emblem has come into focus, and nothing is on its way. */
  const [ready, setReady] = useState(false)
  const invitation = useRef(false)

  const send = async (claim: LinkRequestValues) => {
    setFailure(null)
    setReady(false)
    await settled()
    const result = await request.run(claim)
    if (!result.ok) setFailure(result.error)
    // Who is linked goes into the app from the emblem alone; anyone else is told that the request waits.
    if (!result.ok || result.value.outcome === 'pending_review') setReady(true)
  }

  // Whose address the unit entered ahead is asked nothing, once: whatever comes back, the question is there after it.
  const ahead = state !== null && state.invited && state.open_request === null && state.last_rejected_at === null ? invitedClaim(identity.display_name) : null
  const goesAhead = ahead !== null
  const begin = useRef(send)
  useEffect(() => {
    begin.current = send
  })
  const claim = useRef(ahead)
  useEffect(() => {
    claim.current = ahead
  })
  useEffect(() => {
    if (state === null || invitation.current) return
    invitation.current = true
    if (goesAhead && claim.current !== null) void begin.current(claim.current)
    else
      void settled().then(() => {
        setReady(true)
      })
  }, [goesAhead, state])

  const open = state?.open_request ?? null
  const scene = !ready || state === null ? 'alone' : open === null ? 'ask' : 'wait'
  return (
    <EntryStage scene={scene}>
      {scene === 'alone' ? (
        <p role="status" className="sr-only">
          {t(request.isPending ? 'entry.sending' : 'app.loading')}
        </p>
      ) : (
        <OtherAccount />
      )}
      {scene === 'ask' && state !== null ? (
        <Ask
          values={values}
          rejected={state.last_rejected_at !== null}
          failure={failure}
          onChange={setValues}
          onSend={(next) => {
            void send(entryClaim(next))
          }}
        />
      ) : null}
      {scene === 'wait' && open !== null ? <Waiting request={open} failure={failure} onFailure={setFailure} /> : null}
    </EntryStage>
  )
}
