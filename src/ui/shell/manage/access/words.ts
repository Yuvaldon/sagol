import type { AccessArea, AccessStep, CalendarDate } from '@contracts'
import { t, type I18nKey } from '@i18n'
import type { ReachChoice } from '@logic'
import { dayText } from '../../../patterns/dates'

// The words of permissions (D-612): one scale for every area, and "על מי" in the unit's own names for its levels.

export const AREA_KEYS: Readonly<Record<AccessArea, I18nKey>> = {
  requests: 'access.areas.requests',
  people: 'access.areas.people',
  joins: 'access.areas.joins',
  setup: 'access.areas.setup',
  access: 'access.areas.access',
}

export const STEP_KEYS: Readonly<Record<AccessStep, I18nKey>> = {
  none: 'access.steps.none',
  view: 'access.steps.view',
  edit: 'access.steps.edit',
  approve: 'access.steps.approve',
}

/** A role that says nothing of its reach is given by rank, and the rank says over whom (D-029). */
export function reachText(reach: ReachChoice | null): string {
  if (reach === null) return t('access.byRank')
  return reach.name ?? t(reach.reach === 'self' ? 'access.reach.self' : 'access.reach.organization')
}

const WORD = ' '

/** `עד שבת 14.11`. */
export function untilText(day: CalendarDate): string {
  return [t('access.until'), dayText(day)].join(WORD)
}
