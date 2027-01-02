import type { SheetFailure } from '@contracts'
import { t, type I18nKey } from '@i18n'
import type { RowChange, SheetNote, SheetPage } from '@logic'
import type { DotTone } from '../../kit/StatusDot'
import { daysSpanText, formatInstant } from '../../patterns/dates'

// The sync to the company's sheet in words (D-600).

const SEPARATOR = ' · '
const WORD = ' '

type Standing = NonNullable<SheetPage['health']> | 'unlinked'

const HEALTH = {
  unlinked: { tone: 'off', key: 'companySheet.health.unlinked' },
  paused: { tone: 'off', key: 'companySheet.health.paused' },
  checking: { tone: 'off', key: 'companySheet.health.checking' },
  equal: { tone: 'on', key: 'companySheet.health.equal' },
  trouble: { tone: 'trouble', key: 'companySheet.health.trouble' },
} as const satisfies Record<Standing, { readonly tone: DotTone; readonly key: I18nKey }>

const FAILURES = {
  unreachable: 'companySheet.failure.unreachable',
  refused: 'companySheet.failure.refused',
  layout: 'companySheet.failure.layout',
  full: 'companySheet.failure.full',
  other_file: 'companySheet.failure.otherFile',
  internal: 'companySheet.failure.internal',
} as const satisfies Record<SheetFailure, I18nKey>

const CHANGES = {
  deleted: 'companySheet.note.deleted',
  renamed: 'companySheet.note.renamed',
  moved: 'companySheet.note.moved',
  status: 'companySheet.note.status',
} as const satisfies Record<RowChange, I18nKey>

export interface StandingText {
  readonly tone: DotTone
  /** "מסונכרן", "כבוי". */
  readonly words: string
  /** When everything was last read as equal, while it is: "14:05". */
  readonly time: string | null
}

export function standingText(page: SheetPage, timezone: string | null): StandingText {
  const { tone, key } = HEALTH[page.health ?? 'unlinked']
  return { tone, words: t(key), time: page.health === 'equal' && page.equalAt !== null && timezone !== null ? formatInstant(page.equalAt, timezone, 'time') : null }
}

export const failureText = (failure: SheetFailure): string => t(FAILURES[failure])

const spanOf = (range: { readonly start_date: string | null; readonly end_date: string | null }): string | null =>
  range.start_date === null ? null : daysSpanText(range.start_date, range.end_date ?? range.start_date)

const joined = (...parts: readonly (string | null)[]): string => parts.filter((part) => part !== null).join(SEPARATOR)
const instead = (from: { readonly start_date: string | null; readonly end_date: string | null }): string => {
  const span = spanOf(from)
  return span === null ? t('companySheet.note.instead') : [t('companySheet.note.insteadOf'), span].join(WORD)
}

/** One line of what a run would write, or of what it found otherwise. */
export function noteText(note: SheetNote): string {
  switch (note.kind) {
    case 'add':
      return joined(spanOf(note), t('companySheet.note.add'))
    case 'adopt':
      return joined(spanOf(note), t('companySheet.note.adopt'))
    case 'adopt_days':
    case 'change':
      return joined(spanOf(note), instead(note.from))
    case 'cancel':
      return joined(spanOf(note), t('companySheet.note.cancel'))
    case 'mark':
      return t('companySheet.note.mark')
    case 'days':
      return joined(spanOf(note), t(note.away ? 'companySheet.note.away' : 'companySheet.note.present'))
    case 'row':
      return joined(spanOf(note), note.change === 'moved' && note.found !== null ? [t(CHANGES.moved), spanOf(note.found) ?? t('companySheet.note.noDays')].join(WORD) : t(CHANGES[note.change]))
    case 'unmarked':
      return t('companySheet.note.unmarked')
    case 'not_called_up':
      return t('companySheet.note.notCalledUp')
    case 'name_gone':
      return t('companySheet.note.nameGone')
  }
}

/** A count in words: `שינוי אחד`, `82 שינויים`. */
export const changesText = (count: number): string => (count === 1 ? t('companySheet.oneChange') : [String(count), t('companySheet.changes')].join(WORD))
