import { TagId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { peopleFilter } from '../roster/people'

const TAG = TagId.parse('00000000-0000-4000-8000-000000000001')

describe('who the list of people holds (D-536)', () => {
  it('leaves the inactive out until they are asked for', () => {
    expect(peopleFilter({ inactive: false, tag: null })).toEqual({ where: { kind: 'soldier_status', statuses: ['active'] } })
    expect(peopleFilter({ inactive: true, tag: null })).toEqual({ where: { kind: 'soldier_status', statuses: ['active', 'inactive'] } })
  })

  it('keeps that when one tag is asked for', () => {
    expect(peopleFilter({ inactive: false, tag: TAG })).toEqual({
      where: { kind: 'and', nodes: [{ kind: 'soldier_status', statuses: ['active'] }, { kind: 'tag', match: 'any', tag_ids: [TAG] }] },
    })
  })
})
