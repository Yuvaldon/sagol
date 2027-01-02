import type { I18nKey } from '@i18n'
import type { RowStep } from '@logic'
import type { ButtonProps } from '../../primitives/Button'

/** Each action of a leave in its one word, wherever it is offered. */
export const ACTION_LABELS: Readonly<Record<RowStep, I18nKey>> = {
  askChange: 'leaves.requestChange',
  withdrawChange: 'leaves.withdrawChange',
  approveChange: 'leaves.approve',
  declineChange: 'leaves.reject',
  approve: 'leaves.approve',
  approveMove: 'leaves.approveMove',
  keepDates: 'leaves.keepOriginal',
  decline: 'leaves.reject',
  declineAsked: 'leaves.reject',
  edit: 'leaves.edit',
  askMove: 'leaves.requestMove',
  withdraw: 'leaves.cancel',
  cancel: 'board.cancelLeave',
}

export const ACTION_LOOKS: Readonly<Partial<Record<RowStep, ButtonProps['variant']>>> = { approve: 'tileSolid', approveMove: 'tileSolid', approveChange: 'tileSolid' }
