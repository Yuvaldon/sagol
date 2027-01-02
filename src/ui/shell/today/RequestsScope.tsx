import { FEATURE_IDS, SHELL } from '@config'
import type { AppError, ChangeAnswer, Leave, LeaveId } from '@contracts'
import { t } from '@i18n'
import { cancelKindOf, GivenAnswersProvider, useAnswersGiven, useFeature, useKeepRoundDates, useLeaveActions, useLeaveChange, useLeaveTransition, useWaitsToBeSent, type AnswerStep, type CancelKind, type GivenAnswer, type RowStep } from '@logic'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { failureKey } from '../../errors/messages'
import { Toast, ToastRegion } from '../../kit/Toast'
import { LeaveEditDrawer } from '../../modules/leaves/LeaveEditDrawer'
import { ChangeRequest } from '../../modules/leaves/request/ChangeRequest'
import { LeaveStepDialog, type ClosingStep } from '../../modules/leaves/LeaveStepDialog'
import { RuleGateDialog } from '../../patterns/rules/RuleGate'
import { useRuleGate } from '../../patterns/rules/ruleAnswer'
import { useShellChrome } from '../chrome'
import { REQUEST_ATTRIBUTE, RequestActionsContext, type RequestActions } from './requestActions'

// The answers to the requests of "היום" and of its page (D-467). The rows only ask; what an answer needs lives here,
// above the lists, because a request that is answered leaves its list at once and the last one takes the card with
// it: the rule question of an approval (D-047), the note of a rejection (D-119), a refusal, and the toast that says
// what happened. The toast carries "ביטול" where the actor may take the step back: an approval by who approves, a
// rejection by who may reopen the request (D-063). An answer asks nothing first (D-529): a row shows it in its own place
// while it can be taken back, and the toast is for an answer given anywhere else.

interface Done {
  readonly leave: Leave
  readonly step: 'approve' | 'reject' | CancelKind | `change_${ChangeAnswer}`
}

const SEPARATOR = ' · '

const DONE_KEYS = {
  approve: 'today.approved',
  reject: 'today.rejected',
  withdraw: 'leaves.eventCancelled',
  cancel: 'today.cancelled',
  change_approve: 'today.changeApproved',
  change_decline: 'today.changeDeclined',
  change_withdraw: 'today.changeWithdrawn',
} as const

/** The answers a press takes back by asking again (D-063). An answered change stands: its days are changed as any leave's. */
const REOPENED: ReadonlySet<Done['step']> = new Set(['approve', 'reject'])

type Shown = { readonly kind: 'done'; readonly done: Done } | { readonly kind: 'failed'; readonly error: AppError }

/** The time of an answer that shows in its row; it starts once the answer is stored, and stands while it is held. */
function AnswerClock({ answer, held, onDone }: { readonly answer: GivenAnswer; readonly held: boolean; readonly onDone: (id: LeaveId) => void }) {
  const { id } = answer.leave
  const waits = held || answer.held || answer.now === null
  useEffect(() => {
    if (waits) return undefined
    const timer = setTimeout(() => {
      onDone(id)
    }, SHELL.toastMs)
    return () => {
      clearTimeout(timer)
    }
  }, [id, waits, onDone])
  return null
}

function rowButtons(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[${REQUEST_ATTRIBUTE}]`)]
}

function DoneToast({ done, onClear, onFailure }: { readonly done: Done; readonly onClear: (done: Done) => void; readonly onFailure: (error: AppError) => void }) {
  const actions = useLeaveActions(done.leave)
  const transition = useLeaveTransition()
  const gate = useRuleGate()
  const unsent = useWaitsToBeSent()(done.leave.id)
  const clear = useCallback(() => {
    onClear(done)
  }, [onClear, done])
  const undo = async () => {
    // Taking a step back can break a rule as the step itself can (D-073): the same dialog asks.
    await gate.run(
      (acknowledged) => transition.run(done.leave, 'reopen', '', acknowledged),
      (result) => {
        if (result.ok) clear()
        else onFailure(result.error)
      },
    )
  }
  return (
    <>
      <Toast
        message={[t(DONE_KEYS[done.step]), ...(unsent ? [t('offline.later')] : [])].join(SEPARATOR)}
        {...(actions.reopen && REOPENED.has(done.step)
          ? {
              actionKey: 'common.cancel' as const,
              onAction: () => {
                void undo()
              },
            }
          : {})}
        // The toast stays while its "ביטול" is on its way or asks about a rule: the question is its own.
        held={transition.isPending || gate.asked !== null}
        onDone={clear}
      />
      <RuleGateDialog gate={gate} isPending={transition.isPending} />
    </>
  )
}

export function RequestsScope({ children }: { readonly children: ReactNode }) {
  const transition = useLeaveTransition()
  const gate = useRuleGate()
  const chrome = useShellChrome()
  const small = useFeature(FEATURE_IDS.twoScreens)
  const [closing, setClosing] = useState<{ readonly leave: Leave; readonly step: ClosingStep } | null>(null)
  const [editing, setEditing] = useState<{ readonly leave: Leave; readonly asks: boolean } | null>(null)
  const keep = useKeepRoundDates()
  const change = useLeaveChange()
  const [shown, setShown] = useState<Shown | null>(null)
  /** The place among the rows of the request being answered: the row that takes it gets the keyboard. */
  const answered = useRef<number | null>(null)
  const clear = useCallback(() => {
    setShown(null)
  }, [])
  /** The toast of one answer leaves, and never that of the answer after it. */
  const clearDone = useCallback((done: Done) => {
    setShown((now) => (now?.kind === 'done' && now.done === done ? null : now))
  }, [])
  const fail = useCallback((error: AppError) => {
    setShown({ kind: 'failed', error })
  }, [])
  const { run } = gate
  const { run: send } = transition
  const note = useCallback((leave: Leave) => {
    answered.current = rowButtons().findIndex((button) => button.getAttribute(REQUEST_ATTRIBUTE) === leave.id)
  }, [])
  const { run: keepDates } = keep
  const { answer: answerChange } = change
  const busy = transition.isPending || keep.isPending || change.isPending
  const { given, give, stand, hold, settle } = useAnswersGiven()
  // The answered row is gone, and with it the button that held the keyboard: the row now in its place takes it, or
  // the one before it, or the page's heading. The keyboard is never left on nothing.
  const { focusHeading } = chrome
  const moveOn = useCallback(() => {
    if (answered.current === null) return
    const place = answered.current
    answered.current = null
    const held = document.activeElement
    if (held !== null && held !== document.body && held.isConnected) return
    const rows = rowButtons()
    const next = rows[place] ?? rows[place - 1]
    if (next === undefined) focusHeading()
    else next.focus()
  }, [focusHeading])
  const answer = useCallback(
    (leave: Leave, step: AnswerStep, inRow: boolean) => {
      // One answer at a time: a press while another is on its way is let go, and the button keeps the keyboard.
      if (busy) return
      setShown(null)
      note(leave)
      void run(
        async (acknowledged) => {
          if (inRow) give(leave, step)
          const result = await send(leave, step, '', acknowledged)
          if (!inRow) return result
          if (result.ok) stand(result.value)
          else settle(leave.id)
          return result
        },
        (result) => {
          if (!result.ok) fail(result.error)
          else if (inRow) moveOn()
          else setShown({ kind: 'done', done: { leave: result.value, step } })
        },
      )
    },
    [busy, run, send, note, fail, give, stand, settle, moveOn],
  )
  const takeBack = useCallback(
    (id: LeaveId) => {
      const now = given.get(id)?.now
      if (busy || now === undefined || now === null) return
      // Taking a step back can break a rule as the step itself can (D-073): the same dialog asks.
      void run(
        (acknowledged) => send(now, 'reopen', '', acknowledged),
        (result) => {
          settle(id)
          if (!result.ok) fail(result.error)
        },
      )
    },
    [busy, given, run, send, settle, fail],
  )
  /** A step that asks first, with a note (D-119). */
  const close = useCallback(
    (leave: Leave, step: ClosingStep) => {
      setShown(null)
      note(leave)
      setClosing({ leave, step })
    },
    [note],
  )
  /** The round's own dates kept, and approved: a refused move (D-481). */
  const keepOriginal = useCallback(
    (leave: Leave) => {
      if (busy) return
      setShown(null)
      note(leave)
      void run(
        (acknowledged) => keepDates(leave, acknowledged),
        (result) => {
          if (result.ok) setShown({ kind: 'done', done: { leave: result.value, step: 'approve' } })
          else fail(result.error)
        },
      )
    },
    [busy, run, keepDates, note, fail],
  )
  /** What becomes of other days that were asked for (D-557). */
  const settleChange = useCallback(
    (leave: Leave, kind: ChangeAnswer) => {
      if (busy) return
      setShown(null)
      note(leave)
      void run(
        (acknowledged) => answerChange(leave, kind, acknowledged),
        (result) => {
          if (result.ok) setShown({ kind: 'done', done: { leave: result.value, step: `change_${kind}` } })
          else fail(result.error)
        },
      )
    },
    [busy, run, answerChange, note, fail],
  )
  const actions = useMemo<RequestActions>(() => {
    const edits = (leave: Leave) => {
      setEditing({ leave, asks: false })
    }
    const approve = (leave: Leave, inRow = false) => {
      answer(leave, 'approve', inRow)
    }
    const steps: Readonly<Record<RowStep, (leave: Leave, inRow: boolean) => void>> = {
      approve,
      approveMove: approve,
      keepDates: keepOriginal,
      decline: (leave, inRow) => {
        answer(leave, 'reject', inRow)
      },
      declineAsked: (leave) => {
        close(leave, 'reject')
      },
      edit: edits,
      askMove: edits,
      askChange: (leave) => {
        setEditing({ leave, asks: true })
      },
      withdrawChange: (leave) => {
        settleChange(leave, 'withdraw')
      },
      approveChange: (leave) => {
        settleChange(leave, 'approve')
      },
      declineChange: (leave) => {
        settleChange(leave, 'decline')
      },
      withdraw: (leave) => {
        close(leave, 'cancel')
      },
      cancel: (leave) => {
        close(leave, 'cancel')
      },
    }
    return {
      approve,
      run: (action, leave, inRow = false) => {
        steps[action](leave, inRow)
      },
      takeBack,
      hold,
    }
  }, [answer, keepOriginal, settleChange, close, takeBack, hold])

  useEffect(() => {
    if (shown?.kind === 'done') moveOn()
  }, [shown, moveOn])
  const last = [...given.values()].findLast(({ now }) => now !== null)

  return (
    <RequestActionsContext value={actions}>
      {/* Before the page in the document, so the toast's action is one step back from the page's heading. */}
      <ToastRegion>
        {shown === null ? null : shown.kind === 'failed' ? (
          // A refusal stays until it is read: it has no time of its own, and "סגירה" puts it away.
          <Toast message={t(failureKey(shown.error))} actionKey="common.close" onAction={clear} held onDone={clear} />
        ) : (
          <DoneToast key={shown.done.leave.id} done={shown.done} onClear={clearDone} onFailure={fail} />
        )}
        {/* What a row shows in its place is said here, where a reader listens. */}
        {last === undefined ? null : <span className="sr-only">{t(DONE_KEYS[last.step])}</span>}
      </ToastRegion>
      <GivenAnswersProvider value={given}>{children}</GivenAnswersProvider>
      {[...given.values()].map((one) => (
        <AnswerClock key={one.leave.id} answer={one} held={busy || gate.asked !== null} onDone={settle} />
      ))}
      <RuleGateDialog gate={gate} isPending={busy} />
      {closing === null ? null : (
        <LeaveStepDialog
          leave={closing.leave}
          step={closing.step}
          onDone={(leave) => {
            setShown({ kind: 'done', done: { leave, step: closing.step === 'cancel' ? cancelKindOf(closing.leave) : closing.step } })
          }}
          onClose={() => {
            setClosing(null)
          }}
        />
      )}
      {editing === null ? null : small || editing.asks ? (
        <ChangeRequest
          id={editing.leave.id}
          asks={editing.asks}
          onClose={() => {
            setEditing(null)
          }}
        />
      ) : (
        <LeaveEditDrawer
          leave={editing.leave}
          onClose={() => {
            setEditing(null)
          }}
        />
      )}
    </RequestActionsContext>
  )
}
