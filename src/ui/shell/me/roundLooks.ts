import type { I18nKey } from '@i18n'
import type { RoundDayKind } from '@logic'

// How a day of a soldier's round looks and is named, the same in every calendar of theirs (D-533, D-536): presence is
// filled, a request is green once approved and yellow while it waits, and a day at home is empty.

export const LOOKS: Readonly<Record<RoundDayKind, string>> = {
  present: 'round-run bg-board-present text-on-board-present',
  home: '',
  away: 'round-run bg-board-approved text-on-board-approved',
  waiting: 'round-run bg-board-asked text-on-board-asked',
  outside: 'text-text-faint',
}

export const KIND_KEYS: Readonly<Record<RoundDayKind, I18nKey>> = {
  present: 'me.dayKinds.present',
  home: 'me.dayKinds.home',
  away: 'me.dayKinds.away',
  waiting: 'me.dayKinds.waiting',
  outside: 'me.dayKinds.outside',
}
