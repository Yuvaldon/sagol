import type { SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { matchNames, type NamedSoldier } from './names'

const soldier = (id: string, first_name: string, last_name: string): NamedSoldier => ({ id: id as SoldierId, first_name, last_name })
const NAMES = ['אהוד כהן', 'מיכאל (מיקי) לב', "יהושע (שוקי) הר", 'יונתן (ג׳וני) יאיר פור', 'דן גל', 'דן גל', 'בן-עמי צור']

describe('matchNames (D-600)', () => {
  it('matches a whole name, whatever stands in brackets and however quotes and hyphens are typed', () => {
    const soldiers = [soldier('a', 'אהוד', 'כהן'), soldier('b', 'מיכאל', 'לב'), soldier('c', 'יונתן', 'יאיר פור'), soldier('d', 'בן עמי', 'צור')]
    expect(Object.fromEntries(matchNames(soldiers, NAMES, []))).toEqual({
      a: 'אהוד כהן',
      b: 'מיכאל (מיקי) לב',
      c: 'יונתן (ג׳וני) יאיר פור',
      d: 'בן-עמי צור',
    })
  })

  it('leaves to a person a part of a name, a name that stands twice and one that two soldiers share', () => {
    expect(matchNames([soldier('a', 'אהוד', '')], NAMES, []).size).toBe(0)
    expect(matchNames([soldier('a', 'דן', 'גל')], NAMES, []).size).toBe(0)
    expect(matchNames([soldier('a', 'אהוד', 'כהן'), soldier('b', 'אהוד', 'כהן')], NAMES, []).size).toBe(0)
  })

  it('does not match a name that is someone else’s already, nor an empty one', () => {
    expect(matchNames([soldier('a', 'אהוד', 'כהן')], NAMES, ['אהוד כהן']).size).toBe(0)
    expect(matchNames([soldier('a', '', '')], ['', '()'], []).size).toBe(0)
  })
})
