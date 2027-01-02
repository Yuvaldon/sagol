import { PERSONAL_ID_DIGITS } from '@config'
import type { OnboardingState } from '@contracts'
import { linkRequestIssues, type LinkRequestValues } from './forms'

// What a first entry asks for and sends (D-548): the full name, as the account says it or as it was typed, and the personal
// number, which is a must here: with a close name it links with no one in the loop (D-445).

export interface FirstEntryValues {
  readonly full_name: string
  readonly personal_id: string
}

export type FirstEntryField = keyof FirstEntryValues

const WHITESPACE = /\s+/u
const HEBREW = /\p{Script=Hebrew}/u
const NOT_DIGITS = /\D/gu

const wordsOf = (name: string) => name.trim().split(WHITESPACE).filter((word) => word !== '')

/** The account's own name where it may match: the unit writes its names in Hebrew, so one in another script is not proposed. */
export function proposedFullName(displayName: string | null): string {
  if (displayName === null || !HEBREW.test(displayName)) return ''
  return wordsOf(displayName).join(' ')
}

export function nameToGreet(fullName: string): string | null {
  return wordsOf(fullName)[0] ?? null
}

/** What the field holds of what was typed or pasted: digits, and no more than a personal number has. */
export function personalIdTyped(text: string): string {
  return text.replace(NOT_DIGITS, '').slice(0, PERSONAL_ID_DIGITS)
}

export function entryClaim({ full_name, personal_id }: FirstEntryValues): LinkRequestValues {
  const [first_name = '', ...rest] = wordsOf(full_name)
  return { first_name, last_name: rest.join(' '), claimed_personal_id: personal_id }
}

/** What is still missing before it can be sent, in the order it is asked. */
export function entryIssues(values: FirstEntryValues): FirstEntryField[] {
  const claim = entryClaim(values)
  const refused = new Set(linkRequestIssues(claim).map((issue) => issue.path[0]))
  return [
    ...(refused.has('first_name') || refused.has('last_name') ? (['full_name'] as const) : []),
    ...(values.personal_id.length === PERSONAL_ID_DIGITS && !refused.has('claimed_personal_id') ? [] : (['personal_id'] as const)),
  ]
}

/** What is sent for one whose address the unit entered ahead: nothing is asked. NULL where the account has no whole name. */
export function invitedClaim(displayName: string | null): LinkRequestValues | null {
  const claim = entryClaim({ full_name: displayName ?? '', personal_id: '' })
  return linkRequestIssues(claim).length === 0 ? claim : null
}

/** Whoever the unit invited goes in with no question asked, once: not while a request waits, nor after one was refused. */
export function entersAhead(state: Pick<OnboardingState, 'invited' | 'last_rejected_at'> & { readonly open_request: unknown } | null, displayName: string | null): LinkRequestValues | null {
  return state !== null && state.invited && state.open_request === null && state.last_rejected_at === null ? invitedClaim(displayName) : null
}
