import { UnitId, type Unit } from '@contracts'
import { describe, expect, it } from 'vitest'
import { unitNamesOf } from './unitNames'

const id = (n: number) => UnitId.parse(`00000000-0000-4000-8000-${String(n).padStart(12, '0')}`)
const unit = (n: number, name: string, parent: number | null): Pick<Unit, 'id' | 'name' | 'parent_id'> => ({ id: id(n), name, parent_id: parent === null ? null : id(parent) })

// A company of two platoons, each with a squad 1, and a second company with a platoon and a squad of the same names.
const TREE = [
  unit(1, 'גדוד', null),
  unit(2, 'פלוגה א', 1),
  unit(3, 'מחלקה 1', 2),
  unit(4, 'מחלקה 2', 2),
  unit(5, 'כיתה 1', 3),
  unit(6, 'כיתה 1', 4),
  unit(7, 'כיתה 2', 3),
  unit(8, 'פלוגה ב', 1),
  unit(9, 'מחלקה 1', 8),
  unit(10, 'כיתה 1', 9),
]
const byId = new Map(TREE.map((one) => [one.id, one]))
const names = (...units: number[]) => units.map((n) => unitNamesOf(units.map(id), byId).get(id(n)))

describe('the name a unit goes by in a list (D-540)', () => {
  it('is its own, however deep it stands', () => {
    expect(names(5, 7, 3)).toEqual([['כיתה 1'], ['כיתה 2'], ['מחלקה 1']])
  })

  it('adds the unit above it only where two in sight share a name, and the others keep theirs alone', () => {
    expect(names(5, 6, 7)).toEqual([['כיתה 1', 'מחלקה 1'], ['כיתה 1', 'מחלקה 2'], ['כיתה 2']])
  })

  it('goes on up until the two differ', () => {
    expect(names(5, 10)).toEqual([['כיתה 1', 'מחלקה 1', 'פלוגה א'], ['כיתה 1', 'מחלקה 1', 'פלוגה ב']])
    expect(names(5, 6, 10)).toEqual([['כיתה 1', 'מחלקה 1', 'פלוגה א'], ['כיתה 1', 'מחלקה 2'], ['כיתה 1', 'מחלקה 1', 'פלוגה ב']])
  })

  it('stops where nothing above is read', () => {
    const alone = new Map([5, 6].map((n) => [id(n), { ...unit(n, 'כיתה 1', 99) }]))
    expect([...unitNamesOf([id(5), id(6)], alone).values()]).toEqual([['כיתה 1'], ['כיתה 1']])
  })
})
