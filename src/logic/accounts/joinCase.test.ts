import type { Soldier, SoldierId, Unit, UnitId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { differingParts, joinDifferences, joinUnit, joinableSoldiers } from './joinCase'

// Test data only (iron rule 4).
const REQUEST = { claimed_personal_id: '8132456', email: 'itay@example.test', first_name: 'איתי', last_name: 'כהן' }
const ITAY = { first_name: 'איתי', last_name: 'כהן' }
const beside = (details: { personal_id: string | null; invite_email: string | null } | null, soldier = ITAY) =>
  joinDifferences(REQUEST, { soldier, details, unlinkedBefore: false })

describe('what does not match (D-549)', () => {
  it('a personal number that differs, with both', () => {
    expect(beside({ personal_id: '8123456', invite_email: null })).toEqual([{ field: 'personal_id', asked: '8132456', held: '8123456' }])
  })

  it('nothing when it agrees, in whatever form it was written', () => {
    expect(beside({ personal_id: '813-2456', invite_email: 'Itay@example.test' })).toEqual([])
  })

  it('a card with no number, which the answer fills', () => {
    expect(beside({ personal_id: null, invite_email: null })).toEqual([{ field: 'no_personal_id', asked: '8132456' }])
  })

  it('a name that is not close, and an address the unit wrote otherwise', () => {
    expect(beside({ personal_id: '8132456', invite_email: 'other@example.test' }, { first_name: 'דנה', last_name: 'לוי' })).toEqual([
      { field: 'email', asked: 'itay@example.test', held: 'other@example.test' },
      { field: 'name', asked: 'איתי כהן', held: 'דנה לוי' },
    ])
  })

  it('says nothing of a card the reader may not see', () => {
    expect(beside(null)).toEqual([])
  })

  it('a number that was not typed, and an account that was unlinked', () => {
    // A card the reader may not see: what the server found is still said, without what the card holds.
    expect(joinDifferences(REQUEST, { soldier: ITAY, details: null, unlinkedBefore: false, found: 'personal_id_differs' })).toMatchObject([{ field: 'personal_id', held: null }])
    expect(joinDifferences(REQUEST, { soldier: ITAY, details: null, unlinkedBefore: false, found: 'email_and_id_differ' })).toMatchObject([{ field: 'personal_id', held: null }, { field: 'email', held: null }])
    expect(joinDifferences({ ...REQUEST, claimed_personal_id: null }, { soldier: ITAY, details: null, unlinkedBefore: true })).toEqual([{ field: 'not_typed' }, { field: 'unlinked_before' }])
  })
})

describe('two numbers beside each other', () => {
  it('are parted where they differ', () => {
    expect(differingParts('8132456', '8123456')).toEqual({ before: '81', differs: '32', after: '456' })
    expect(differingParts('8123456', '8123456')).toEqual({ before: '8123456', differs: '', after: '' })
    expect(differingParts('81', '811')).toEqual({ before: '81', differs: '', after: '' })
    expect(differingParts('811', '81')).toEqual({ before: '81', differs: '1', after: '' })
  })
})

describe('where a new one is added', () => {
  const unit = (id: string) => ({ id: id as UnitId }) as Unit
  const [root, first, second] = [unit('root'), unit('first'), unit('second')]
  const of = (...pairs: [string, Unit | undefined][]) => new Map(pairs.flatMap(([id, one]) => (one === undefined ? [] : [[id as SoldierId, one.id] as const])))

  it("the commander's own unit, else the one with the most people, else the first", () => {
    expect(joinUnit([root, first, second] as Unit[], of(['me', second], ['a', first], ['b', first]), 'me' as SoldierId)).toBe(second)
    expect(joinUnit([root, first] as Unit[], of(['me', second], ['a', first]), 'me' as SoldierId)).toBe(first)
    expect(joinUnit([root, first] as Unit[], of(), null)).toBe(root)
    expect(joinUnit([], of(), null)).toBeNull()
  })
})

describe('whom else it may be', () => {
  it('live soldiers with no account of their own', () => {
    const soldier = (id: string, archived_at: string | null = null) => ({ id: id as SoldierId, archived_at }) as Soldier
    const all = [soldier('free'), soldier('linked'), soldier('unlinked'), soldier('archived', '2026-11-01T00:00:00Z')]
    const accounts = [
      { soldier_id: 'linked' as SoldierId, revoked_at: null },
      { soldier_id: 'unlinked' as SoldierId, revoked_at: '2026-11-01T00:00:00Z' as never },
    ]
    expect(joinableSoldiers(all, accounts).map((one) => one.id)).toEqual(['free', 'unlinked'])
  })

  it('offers them by their names, as every list of people is', () => {
    const named = (id: string, last_name: string) => ({ id, first_name: 'דן', last_name, archived_at: null }) as unknown as Soldier
    expect(joinableSoldiers([named('b', 'שגיא'), named('a', 'אבן'), named('c', 'כהן')], []).map((one) => one.id)).toEqual(['a', 'c', 'b'])
  })
})
