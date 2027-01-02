import { SoldierId, type Soldier } from '@contracts'
import { describe, expect, it } from 'vitest'
import { peopleText } from './people'

// Test data only (iron rule 4).

const people = ['עידו אזולאי', 'יואב דהן', 'יעל סלע', 'נדב גבאי'].map((name, n) => {
  const [first_name, last_name] = name.split(' ')
  return { id: SoldierId.parse(`00000000-0000-4000-8000-00000000000${String(n + 1)}`), first_name, last_name } as Soldier
})
const ids = people.map((person) => person.id)

describe('whom a request is for, in words (D-544)', () => {
  it.each([
    [0, null],
    [1, 'עידו אזולאי'],
    [2, 'עידו אזולאי, יואב דהן'],
    [3, 'עידו אזולאי ועוד 2'],
    [4, 'כולם, 4 חיילים'],
  ])('of %i', (count, words) => {
    expect(peopleText(ids.slice(0, count), people)).toBe(words)
  })

  it('names the one person there is, and never "everyone"', () => {
    expect(peopleText(ids.slice(0, 1), people.slice(0, 1))).toBe('עידו אזולאי')
  })
})
