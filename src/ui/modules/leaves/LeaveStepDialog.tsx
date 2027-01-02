import { FEATURE_IDS } from '@config'
import type { AppError, Leave } from '@contracts'
import { useFeature, useLeaveActions, useLeaveTransition } from '@logic'
import { useState } from 'react'
import { SmallDialog } from '../../patterns/Dialogs'
import { FailureNotice } from '../../patterns/Notices'
import { TextAreaField } from '../../primitives/TextAreaField'
import { RuleGateDialog } from '../../patterns/rules/RuleGate'
import { useRuleGate } from '../../patterns/rules/ruleAnswer'

// Rejecting or cancelling a leave asks first (D-119): the leave closes and leaves the board. The note is optional
// and becomes a shared comment, so its field shows only to who may write one.

export type ClosingStep = 'reject' | 'cancel'

const TITLES = { reject: 'leaves.rejectTitle', cancel: 'leaves.cancelTitle' } as const
const CONFIRMS = { reject: 'leaves.reject', cancel: 'leaves.cancel' } as const

export function LeaveStepDialog({
  leave,
  step,
  onClose,
  onDone,
}: {
  readonly leave: Leave
  readonly step: ClosingStep
  readonly onClose: () => void
  /** The step landed: the leave as it now is. */
  readonly onDone?: (leave: Leave) => void
}) {
  const actions = useLeaveActions(leave)
  const transition = useLeaveTransition()
  const gate = useRuleGate()
  // In the pilot's two screens a closed request has no page to be opened again from.
  const paired = useFeature(FEATURE_IDS.twoScreens)
  const [note, setNote] = useState('')
  const [failure, setFailure] = useState<AppError | null>(null)

  async function confirm() {
    setFailure(null)
    // Closing a leave can break a maximum (D-073): the same dialog asks for the acknowledgment.
    await gate.run(
      (acknowledged) => transition.run(leave, step, actions.comment.shared ? note : '', acknowledged),
      (result) => {
        if (!result.ok) {
          setFailure(result.error)
          return
        }
        onDone?.(result.value)
        onClose()
      },
    )
  }

  return (
    <SmallDialog
      titleKey={TITLES[step]}
      hintKey={paired ? 'leaves.closeHintScreens' : 'leaves.closeHint'}
      confirmKey={CONFIRMS[step]}
      isPending={transition.isPending}
      onCancel={onClose}
      onConfirm={() => {
        void confirm()
      }}
    >
      {actions.comment.shared ? <TextAreaField labelKey="leaves.note" name="note" value={note} onChange={setNote} error={null} /> : null}
      {failure === null ? null : <FailureNotice error={failure} />}
      <RuleGateDialog gate={gate} isPending={transition.isPending} />
    </SmallDialog>
  )
}
