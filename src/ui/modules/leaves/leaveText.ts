import type { Leave, LeaveType, Soldier, SoldierId } from '@contracts'
import { t, type I18nKey } from '@i18n'
import { fullName, type MyUpdateLine } from '@logic'
import { daysText } from '../../board/labels'
import { daysSpanText } from '../../patterns/dates'

// How a leave is written wherever it is listed: its days, its type and the people around it (D-119, D-120). The
// details drawer and the inbox say the same thing.

const DAYS_SEPARATOR = ' '

export function leaveDatesText(leave: Pick<Leave, 'start_date' | 'end_date'>): string {
  return daysSpanText(leave.start_date, leave.end_date)
}

/** The days a soldier asks for instead, while they wait for an answer (D-557); NULL when nothing is asked. */
export function askedDaysText(leave: Pick<Leave, 'asked_change'>): string | null {
  return leave.asked_change === null ? null : t('leaves.changeAsked') + leaveDatesText(leave.asked_change)
}

export function leaveDaysText(leave: Pick<Leave, 'start_date' | 'end_date'>): string {
  return daysText(leave)
}

/** Names by id. Whoever the actor cannot read has a neutral name (D-119). */
export function personNames(soldiers: readonly Soldier[]): (id: SoldierId | null) => string {
  const byId = new Map(soldiers.map((soldier) => [soldier.id, fullName(soldier)]))
  return (id) => (id === null ? t('leaves.unknownPerson') : (byId.get(id) ?? t('leaves.unknownPerson')))
}

export function typeNameOf(type: LeaveType | null): string {
  return type?.name ?? t('leaves.unknownType')
}

const VERB_KEYS: Readonly<Record<Exclude<MyUpdateLine['update']['kind'], 'comment'>, I18nKey>> = {
  created: 'myLeaves.updateVerbs.created',
  updated: 'myLeaves.updateVerbs.updated',
  rescheduled: 'myLeaves.updateVerbs.rescheduled',
  approved: 'myLeaves.updateVerbs.approved',
  rejected: 'myLeaves.updateVerbs.rejected',
  cancelled: 'myLeaves.updateVerbs.cancelled',
  reopened: 'myLeaves.updateVerbs.reopened',
  change_approved: 'myLeaves.updateVerbs.change_approved',
  change_declined: 'myLeaves.updateVerbs.change_declined',
}

/** "דן כהן אישר את הבקשה", or "דן כהן הוסיף הערה על הבקשה". */
export function updateText(line: MyUpdateLine, nameOf: (id: SoldierId | null) => string): string {
  const { kind, actor_id } = line.update
  const what = kind === 'comment' ? [t('myLeaves.updateComment')] : [t(VERB_KEYS[kind]), t(kind === 'change_approved' || kind === 'change_declined' ? 'myLeaves.updateChange' : 'myLeaves.updateObject')]
  return [nameOf(actor_id), ...what].join(DAYS_SEPARATOR)
}
