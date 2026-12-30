import { SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import type { PeopleItem } from './people'
import { viewAsChoices } from './viewAsChoices'

// Sample ids, test data only.
const ME = SoldierId.parse('00000000-0000-4000-8000-000000000001')
const OTHER = SoldierId.parse('00000000-0000-4000-8000-000000000002')
const row = (id: SoldierId) => ({ kind: 'soldier', key: id, soldier: { id } }) as unknown as PeopleItem
const HEADING = { kind: 'group', key: 'g' } as unknown as PeopleItem

describe('whom an administrator may look at the app as (D-507)', () => {
  it('is every listed soldier but themself, in the order of the list', () => {
    expect(viewAsChoices([HEADING, row(ME), row(OTHER)], ME)).toEqual([row(OTHER)])
    expect(viewAsChoices([row(ME)], ME)).toEqual([])
  })
})
