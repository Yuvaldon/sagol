import { t, type I18nKey } from '@i18n'
import type { DayPart, Move, NextMove, When } from '@logic'
import { formatDate } from '../../patterns/dates'

// The words of the next move and of the greeting (D-522). Which move, which day and which form of it are the logic's
// (`nextMove`); this only says them: "יוצא בעוד 3 ימים, ביום שישי".

const WORD = ' '
const COMMA = ', '
const TWO = 2

export const GREETINGS: Readonly<Record<DayPart, I18nKey>> = {
  morning: 'today.greetings.morning',
  noon: 'today.greetings.noon',
  evening: 'today.greetings.evening',
  night: 'today.greetings.night',
}

const MOVES: Readonly<Record<Move['move'], I18nKey>> = { out: 'today.moves.out', back: 'today.moves.back' }

function onDay(day: string): string {
  return [t('today.moves.on'), formatDate(day, 'weekdayLong')].join('')
}

function whenText(when: When, short: boolean): string {
  switch (when.kind) {
    case 'today':
      return t('today.moves.today')
    case 'tomorrow':
      return t('today.moves.tomorrow')
    case 'on':
      return [onDay(when.day), formatDate(when.day, 'dayMonthDigits')].join(COMMA)
    case 'in': {
      if (short) return onDay(when.day)
      const days = when.days === TWO ? t('today.moves.inTwo') : [t('today.moves.in'), String(when.days), t('today.moves.days')].join(WORD)
      return [days, onDay(when.day)].join(COMMA)
    }
  }
}

function said({ move, when }: Move, short: boolean): string {
  return [t(MOVES[move]), whenText(when, short)].join(WORD)
}

/** The move and its day, in the fewest words: "חוזר ביום ראשון". */
export function moveShortText(next: NextMove): string {
  return said(next, true)
}

/** The sentence: the move, and on its own day the one after it. */
export function moveText(next: NextMove): string {
  return [said(next, false), ...(next.then === null ? [] : [said(next.then, true)])].join(COMMA)
}
