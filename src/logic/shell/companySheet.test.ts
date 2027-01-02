import { LeaveId, SheetLinkId, SoldierId, type SheetLink, type SheetOverview, type SheetPerson, type SheetRowFacts, type Soldier } from '@contracts'
import { describe, expect, it } from 'vitest'
import { rowChangeOf, sheetPageOf } from './companySheet'

// What the screen of the sync says of each soldier (D-600). Test data only (iron rule 4).

const id = (n: number) => `00000000-0000-4000-8000-00000000000${String(n)}`
const [DAN, NOA, GIL] = [1, 2, 3].map((n) => SoldierId.parse(id(n))) as [SoldierId, SoldierId, SoldierId]
const soldier = (soldierId: SoldierId, first_name: string) => ({ id: soldierId, first_name, last_name: 'Levi' }) as unknown as Soldier
const SOLDIERS = [soldier(NOA, 'Noa'), soldier(GIL, 'Gil'), soldier(DAN, 'Dan')]
const person = (soldier_id: SoldierId, sheet_name: string | null, more: Partial<SheetPerson> = {}) => ({ id: soldier_id, soldier_id, sheet_name, is_marked: true, is_overruled: false, ...more }) as unknown as SheetPerson

const overview = (link: Partial<SheetLink> = {}, more: Partial<SheetOverview> = {}): SheetOverview => ({
  link: {
    id: SheetLinkId.parse(id(9)),
    sheet_id: 'sheet',
    is_active: true,
    started_at: '2027-01-10T08:00:00Z',
    names: ['Dan Levi', 'Noa L', 'Gil Levi', 'Somebody'],
    steps: [],
    differences: [],
    failure: null,
    failing_since: null,
    checked_at: '2027-01-10T10:00:00Z',
    equal_at: '2027-01-10T10:00:00Z',
    changed_at: '2027-01-10T08:00:00Z',
    ...link,
  } as unknown as SheetLink,
  people: [person(DAN, 'Dan Levi'), person(NOA, 'Noa L'), person(GIL, null)],
  unmatched: [],
  read_at: '2027-01-10T10:02:00Z',
  ...more,
})
const DAYS = { start_date: '2027-01-12', end_date: '2027-01-14' }
const row = (found: SheetRowFacts | null) => ({ kind: 'row' as const, soldier_id: DAN, leave_id: LeaveId.parse(id(7)), ...DAYS, found })
const facts = (more: Partial<SheetRowFacts> = {}): SheetRowFacts => ({ name: 'Dan Levi', ...DAYS, status: 'approved', ...more })

describe('the page of the sync (D-600)', () => {
  it('lists who needs something first, then the rest by name, and says a name that is written otherwise', () => {
    const page = sheetPageOf(overview({ differences: [{ kind: 'unmarked', soldier_id: NOA }] }, { people: [person(DAN, 'Dan Levi'), person(NOA, 'Noa L')], unmatched: [GIL] }), SOLDIERS)
    expect(page.lines.map((line) => [line.soldier.first_name, line.state, line.needsSomeone, line.otherName])).toEqual([
      ['Gil', 'unmatched', true, null],
      ['Noa', 'differs', true, 'Noa L'],
      ['Dan', 'equal', false, null],
    ])
    expect(page).toMatchObject({ health: 'trouble', isActive: true, maySwitch: true, freeNames: ['Gil Levi', 'Somebody'] })
  })

  it('shows what a run would write until it is started, and nothing of it after', () => {
    const steps = [{ kind: 'add' as const, soldier_id: DAN, ...DAYS }, { kind: 'mark' as const, soldier_id: DAN }]
    const before = sheetPageOf(overview({ is_active: false, steps }), SOLDIERS)
    expect(before).toMatchObject({ health: 'paused', waiting: 2, maySwitch: true })
    expect(before.lines.map((line) => [line.soldier.first_name, line.state, line.notes.length])).toEqual([['Dan', 'waits', 2], ['Noa', 'equal', 0], ['Gil', 'left_out', 0]])
    expect(sheetPageOf(overview({ steps }), SOLDIERS)).toMatchObject({ waiting: 0 })
  })

  it('may be started only after the sheet was read, and paused at any time', () => {
    expect(sheetPageOf(overview({ is_active: false, checked_at: null }), SOLDIERS)).toMatchObject({ maySwitch: false, lines: [] })
    expect(sheetPageOf(overview({ is_active: false, failure: 'refused' }), SOLDIERS).maySwitch).toBe(false)
    expect(sheetPageOf(overview({ failure: 'refused' }), SOLDIERS).maySwitch).toBe(true)
    expect(sheetPageOf({ ...overview(), link: null }, SOLDIERS)).toMatchObject({ health: null, maySwitch: false, lines: [] })
  })

  it('does not say twice what a changed row already says, and still says every other day', () => {
    const days = (start_date: string, end_date: string, away: boolean) => ({ kind: 'days' as const, soldier_id: DAN, start_date, end_date, away })
    const moved = row(facts({ start_date: '2027-01-20', end_date: '2027-01-22' }))
    const page = sheetPageOf(overview({ differences: [moved, days('2027-01-12', '2027-01-14', true), days('2027-01-20', '2027-01-22', false), days('2027-02-01', '2027-02-01', false)] }), SOLDIERS)
    expect(page.lines[0]?.notes.map((note) => [note.kind, 'start_date' in note ? note.start_date : null])).toEqual([['row', '2027-01-12'], ['days', '2027-02-01']])
  })

  it('offers to write over what was changed by hand, and not what only a name or the sheet itself can settle', () => {
    const lineWith = (differences: SheetLink['differences'], link: Partial<SheetLink> = {}, people = [person(DAN, 'Dan Levi')]) => sheetPageOf(overview({ differences, ...link }, { people }), SOLDIERS).lines[0]
    expect(lineWith([row(null)])).toMatchObject({ state: 'differs', mayOverrule: true, isOverruled: false })
    expect(lineWith([{ kind: 'not_called_up', soldier_id: DAN }])).toMatchObject({ state: 'differs', mayOverrule: false })
    expect(lineWith([{ kind: 'name_gone', soldier_id: DAN }])).toMatchObject({ state: 'differs', mayOverrule: false, mayMatch: true })
    expect(lineWith([row(null)], { is_active: false })).toMatchObject({ mayOverrule: false })
    expect(lineWith([row(null)], {}, [person(DAN, 'Dan Levi', { is_overruled: true })])).toMatchObject({ mayOverrule: false, isOverruled: true, needsSomeone: false })
  })

  it('tells of a lost row apart from the soldiers, and lets it go only while the sync goes on', () => {
    const lost = { kind: 'lost_row' as const, found: facts({ name: 'Somebody' }) }
    expect(sheetPageOf(overview({ differences: [lost] }), SOLDIERS)).toMatchObject({ health: 'trouble', lost: [{ name: 'Somebody' }], mayDismissLost: true })
    expect(sheetPageOf(overview({ differences: [lost], failure: 'layout' }), SOLDIERS).mayDismissLost).toBe(false)
  })

  it('says what was done to a row: gone, another name, other days, or its answer', () => {
    expect(rowChangeOf(row(null), 'Dan Levi')).toBe('deleted')
    expect(rowChangeOf(row(facts({ name: 'Somebody', status: 'rejected' })), 'Dan Levi')).toBe('renamed')
    expect(rowChangeOf(row(facts({ end_date: '2027-01-13' })), 'Dan Levi')).toBe('moved')
    expect(rowChangeOf(row(facts({ status: 'rejected' })), 'Dan Levi')).toBe('status')
    const one = { ...row(facts({ start_date: '2027-01-12', end_date: null, status: 'other' })), end_date: '2027-01-12' }
    expect(rowChangeOf(one, 'Dan Levi')).toBe('status')
  })
})
