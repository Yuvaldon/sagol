import { describe, expect, it } from 'vitest'
import { entryClaim, entersAhead, entryIssues, invitedClaim, nameToGreet, personalIdTyped, proposedFullName } from './firstEntry'

// Test data only (iron rule 4).

describe('the name of a first entry (D-548)', () => {
  it('is proposed from the account only as the unit would write it: in Hebrew', () => {
    expect(proposedFullName('  יעל   סלע ')).toBe('יעל סלע')
    expect(proposedFullName('Yael Sela')).toBe('')
    expect(proposedFullName(null)).toBe('')
  })

  it('is greeted by its first word', () => {
    expect(nameToGreet('יעל בן דוד')).toBe('יעל')
    expect(nameToGreet('  ')).toBeNull()
  })
})

describe('the personal number', () => {
  it('holds digits only, and no more than it has', () => {
    expect(personalIdTyped('12-34 אב5')).toBe('12345')
    expect(personalIdTyped('123456789')).toBe('1234567')
  })
})

describe('what a first entry sends', () => {
  it('the first word is the first name, and the rest the last', () => {
    expect(entryClaim({ full_name: ' יעל בן  דוד ', personal_id: '1234567' })).toEqual({ first_name: 'יעל', last_name: 'בן דוד', claimed_personal_id: '1234567' })
  })

  it('needs both names and the whole number', () => {
    expect(entryIssues({ full_name: 'יעל סלע', personal_id: '1234567' })).toEqual([])
    expect(entryIssues({ full_name: 'יעל', personal_id: '123' })).toEqual(['full_name', 'personal_id'])
  })

  it('one the unit invited sends the name of the account, in any language, and no number', () => {
    expect(invitedClaim('Yael Sela')).toEqual({ first_name: 'Yael', last_name: 'Sela', claimed_personal_id: '' })
    expect(invitedClaim('Yael')).toBeNull()
    expect(invitedClaim(null)).toBeNull()
  })

  it('only who the unit invited goes ahead, and neither while a request waits nor after a refusal', () => {
    const invited = { invited: true, open_request: null, last_rejected_at: null }
    expect(entersAhead(invited, 'יעל סלע')).toEqual(invitedClaim('יעל סלע'))
    expect(entersAhead({ ...invited, invited: false }, 'יעל סלע')).toBeNull()
    expect(entersAhead({ ...invited, last_rejected_at: '2026-11-08T08:00:00.000Z' }, 'יעל סלע')).toBeNull()
    expect(entersAhead(null, 'יעל סלע')).toBeNull()
  })
})
