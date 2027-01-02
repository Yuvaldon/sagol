import type { Soldier, SoldierId } from '@contracts'
import { t } from '@i18n'
import { fullName } from '@logic'

// Whom something is for, in words (D-544).

const WORD = ' '
const COMMA = ', '
/** More names than this are the first one and how many more. */
const NAMED = 2

/** `חייל אחד`, `18 חיילים`. */
export function countText(count: number): string {
  return count === 1 ? t('request.oneSoldier') : [String(count), t('request.soldiers')].join(WORD)
}

/** `יעל סלע`, `עידו אזולאי, יואב דהן`, `עידו אזולאי ועוד 4`, `כולם, 18 חיילים`; NULL for nobody. */
export function peopleText(chosen: readonly SoldierId[], people: readonly Soldier[]): string | null {
  const names = chosen.flatMap((id) => {
    const person = people.find((one) => one.id === id)
    return person === undefined ? [] : [fullName(person)]
  })
  const [first] = names
  if (first === undefined) return null
  if (names.length > 1 && names.length === people.length) return [t('request.everyone'), countText(names.length)].join(COMMA)
  if (names.length <= NAMED) return names.join(COMMA)
  return [first, t('request.andMore'), String(names.length - 1)].join(WORD)
}
