import type { DeploymentId, LeaveId, LeaveTypeId, SheetDifference, SoldierId, Timestamp, UnitId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { sheetHealth, soldiersOfSheet, type SheetSource, type SheetStanding } from './state'

const UNIT = 'unit' as UnitId
const TYPE = 'home' as LeaveTypeId
const soldier = (id: string, more: Partial<SheetSource['soldiers'][number]> = {}) => ({ id: id as SoldierId, first_name: id, last_name: 'X', status: 'active' as const, archived_at: null, ...more })
const leave = (id: string, more: Partial<SheetSource['leaves'][number]> = {}) => ({
  id: id as LeaveId,
  soldier_id: 'dan' as SoldierId,
  leave_type_id: TYPE,
  start_date: '2027-01-10',
  end_date: '2027-01-12',
  status: 'approved' as const,
  availability_effect_override: null,
  ...more,
})
const person = (id: string, sheet_name: string | null) => ({ soldier_id: id as SoldierId, sheet_name, is_marked: false, is_overruled: false })
const source = (more: Partial<SheetSource> = {}): SheetSource => ({
  soldiers: [soldier('dan'), soldier('noa')],
  leaves: [],
  leave_types: [{ id: TYPE, availability_effect: 'unavailable' }],
  deployments: [{ id: 'rotation' as DeploymentId, unit_id: UNIT, start_date: '2027-01-03', end_date: '2027-03-02', archived_at: null, closed_at: null }],
  deployment_members: [],
  units: [{ id: UNIT, parent_id: null, unit_level_id: null }],
  unit_memberships: ['dan', 'noa', 'gone', 'off'].map((id) => ({ soldier_id: id as SoldierId, unit_id: UNIT, valid_from: '2026-01-01', valid_to: null })),
  sheet_people: [person('dan', 'Dan X')],
  ...more,
})

describe('soldiersOfSheet (D-600)', () => {
  it('speaks of who was matched, on the days they serve, and asks of everyone else who serves', () => {
    const { matched, unmatched } = soldiersOfSheet(source())
    expect(matched).toMatchObject([{ soldier_id: 'dan', sheet_name: 'Dan X', serves: [{ valid_from: '2027-01-03', valid_to: '2027-03-02' }] }])
    expect(unmatched.map(({ id }) => id)).toEqual(['noa'])
  })

  it('counts a leave as away only once it is approved, and by what it does and not by its name', () => {
    const leaves = [
      leave('approved'),
      leave('waits', { status: 'pending' }),
      leave('refused', { status: 'rejected' }),
      leave('cancelled', { status: 'cancelled' }),
      leave('present', { availability_effect_override: 'available' }),
      leave('noa', { soldier_id: 'noa' as SoldierId }),
    ]
    expect(soldiersOfSheet(source({ leaves })).matched[0]?.leaves.map((row) => [row.id, row.is_away])).toEqual([
      ['approved', true],
      ['waits', false],
      ['refused', false],
      ['cancelled', false],
      ['present', false],
    ])
  })

  it('leaves out who was archived, and does not ask of who is hidden, who was said to be nobody there, or who serves in none that is open', () => {
    const soldiers = [soldier('gone', { archived_at: '2026-12-01T00:00:00Z' }), soldier('off', { status: 'inactive' }), soldier('noa'), soldier('guest')]
    const people = [person('gone', 'Gone X'), person('noa', null)]
    expect(soldiersOfSheet(source({ soldiers, sheet_people: people }))).toEqual({ matched: [], unmatched: [] })
    const closed = source().deployments.map((rotation) => ({ ...rotation, closed_at: '2027-03-03T00:00:00Z' }))
    expect(soldiersOfSheet(source({ deployments: closed, sheet_people: [] })).unmatched).toEqual([])
  })
})

describe('sheetHealth (D-600)', () => {
  const at = (time: string) => `2027-01-10T${time}:00Z` as Timestamp
  const LIMITS = { staleMs: 900_000 }
  const standing = (link: Partial<NonNullable<SheetStanding['link']>> = {}, unmatched: SoldierId[] = []): SheetStanding => ({
    link: { is_active: true, failure: null, differences: [], checked_at: at('10:00'), equal_at: at('10:00'), changed_at: at('08:00'), ...link },
    unmatched,
    read_at: at('10:10'),
  })
  const lost: SheetDifference = { kind: 'name_gone', soldier_id: 'dan' as SoldierId }

  it('is equal only while the board was read as the same and not long ago', () => {
    expect(sheetHealth(standing(), LIMITS)).toBe('equal')
    expect(sheetHealth(standing({ equal_at: at('09:50') }), LIMITS)).toBe('trouble')
  })

  it('is trouble on a failure, a difference, or someone who has no name there', () => {
    expect(sheetHealth(standing({ failure: 'refused' }), LIMITS)).toBe('trouble')
    expect(sheetHealth(standing({ differences: [lost] }), LIMITS)).toBe('trouble')
    expect(sheetHealth(standing({}, ['noa' as SoldierId]), LIMITS)).toBe('trouble')
  })

  it('is paused whatever was found, checks right after it was linked or started, and is nothing where nothing is linked', () => {
    expect(sheetHealth(standing({ is_active: false, failure: 'refused' }), LIMITS)).toBe('paused')
    expect(sheetHealth(standing({ equal_at: null, changed_at: at('10:09') }), LIMITS)).toBe('checking')
    const linked = { is_active: false, checked_at: null, equal_at: null, changed_at: at('10:09') }
    expect(sheetHealth(standing(linked), LIMITS)).toBe('checking')
    expect(sheetHealth(standing({ ...linked, changed_at: at('09:00') }), LIMITS)).toBe('paused')
    expect(sheetHealth(standing({ ...linked, failure: 'refused' }), LIMITS)).toBe('paused')
    expect(sheetHealth({ link: null, unmatched: [], read_at: at('10:10') }, LIMITS)).toBeNull()
  })
})
