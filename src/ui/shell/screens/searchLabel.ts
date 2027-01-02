import type { PeopleListId } from '@config'
import { t, type I18nKey } from '@i18n'

const LABELS = { requests: 'screens.searchRequests', people: 'screens.searchPeople' } as const satisfies Readonly<Record<PeopleListId, I18nKey>>

/** What the field of a list says, on a phone and on a wide screen. */
export const searchLabel = (list: PeopleListId): string => t(LABELS[list])
