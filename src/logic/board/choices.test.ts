import type { CommandRankId, TagId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { NO_RULES, type SoldierFilter } from '../view-state/filter'
import { chosenOf, withChoice } from './choices'

// Test data only (iron rule 4).
const DRIVER = 'driver' as TagId
const MEDIC = 'medic' as TagId
const SQUAD = 'squad' as CommandRankId
const tag = (...tagIds: TagId[]) => ({ kind: 'tag', negate: false, tagIds }) as const
const rank = (...rankIds: CommandRankId[]) => ({ kind: 'rank', negate: false, rankIds }) as const

describe('the ready made conditions of a board (D-558)', () => {
  it('a tag and a rank, each read from the filter the address holds', () => {
    expect(chosenOf({ kind: 'rules', filter: NO_RULES })).toEqual({ tag: null, rank: null })
    expect(chosenOf({ kind: 'rules', filter: { ...NO_RULES, rules: [tag(DRIVER), rank(SQUAD)] } })).toEqual({ tag: DRIVER, rank: SQUAD })
  })

  it('reads no choice from a condition that is more than one', () => {
    expect(chosenOf({ kind: 'other' })).toEqual({ tag: null, rank: null })
    expect(chosenOf({ kind: 'rules', filter: { ...NO_RULES, rules: [tag(DRIVER, MEDIC)] } })).toEqual({ tag: null, rank: null })
    expect(chosenOf({ kind: 'rules', filter: { ...NO_RULES, rules: [{ ...tag(DRIVER), negate: true }] } })).toEqual({ tag: null, rank: null })
  })

  it('a choice takes the place of the last of its kind, and keeps the others and the unit', () => {
    const held: SoldierFilter = { ...NO_RULES, unitId: 'unit' as never, rules: [tag(DRIVER), rank(SQUAD)] }
    expect(withChoice({ kind: 'rules', filter: held }, tag(MEDIC))).toEqual({ ...held, rules: [rank(SQUAD), tag(MEDIC)] })
    expect(withChoice({ kind: 'rules', filter: held }, 'tag')).toEqual({ ...held, rules: [rank(SQUAD)] })
    expect(withChoice({ kind: 'other' }, rank(SQUAD))).toEqual({ ...NO_RULES, rules: [rank(SQUAD)] })
  })
})
