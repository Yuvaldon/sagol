import type { CalendarDate, LeaveId, SheetRowFacts, SheetRowStatus, SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { planSheet, type SheetLeave, type SheetPlan, type SheetSoldier, type SheetState, type SheetTabRow, type SheetWritten } from './plan'

const day = (date: string) => `2027-${date}` as CalendarDate
const id = (name: string) => name as LeaveId
const DAN = 'dan' as SoldierId

const leave = (name: string, start: string, end: string, is_away = true): SheetLeave => ({ id: id(name), start_date: day(start), end_date: day(end), is_away })
const dan = (leaves: readonly SheetLeave[], more: Partial<SheetSoldier> = {}): SheetSoldier => ({
  soldier_id: DAN,
  sheet_name: 'דן גל',
  is_marked: true,
  is_overruled: false,
  serves: [{ valid_from: day('01-03'), valid_to: day('03-02') }],
  leaves,
  ...more,
})
const facts = (start: string, end: string, status: SheetRowStatus = 'approved', name = 'דן גל'): SheetRowFacts => ({ name, start_date: day(start), end_date: day(end), status })
const row = (number: number, what: SheetRowFacts, leave_id: string | null = null): SheetTabRow => ({ row: number, leave_id, facts: what })
const sheet = (rows: readonly SheetTabRow[], more: Partial<SheetState> = {}): SheetState => ({
  rows,
  people: [{ row: 5, name: 'דן גל', is_marked: true }, { row: 6, name: 'אחר', is_marked: false }],
  free: [62, 63, 64],
  days: { start_date: day('01-01'), end_date: day('03-09') },
  ...more,
})
const last = (name: string, what: SheetRowFacts): SheetWritten => ({
  leave_id: id(name),
  sheet_name: what.name,
  start_date: what.start_date ?? day('01-01'),
  end_date: what.end_date ?? day('01-01'),
  status: what.status,
  sending: null,
})
const writesOf = (plan: SheetPlan) => plan.writes.map((write) => [write.kind, write.row])

describe('planSheet: what the app adds and takes over (D-600)', () => {
  it('adds a row for each leave in the first empty rows, by days, and remembers them', () => {
    const plan = planSheet([dan([leave('b', '02-01', '02-04'), leave('a', '01-10', '01-12')])], sheet([]), [])
    expect(plan.writes).toEqual([
      { kind: 'add', row: 62, leave_id: 'a', facts: facts('01-10', '01-12') },
      { kind: 'add', row: 63, leave_id: 'b', facts: facts('02-01', '02-04') },
    ])
    expect(plan.written).toEqual([last('a', facts('01-10', '01-12')), last('b', facts('02-01', '02-04'))])
    expect(plan.steps.map((step) => step.kind)).toEqual(['add', 'add'])
    expect(plan.differences).toEqual([])
  })

  it('does nothing when the sheet says the same', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, facts('01-10', '01-12'), 'a')]), [last('a', facts('01-10', '01-12'))])
    expect(plan).toMatchObject({ writes: [], marks: [], steps: [], differences: [], marked: [DAN], is_full: false })
  })

  it('takes over a row written by hand with the same days: its id alone', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, facts('01-10', '01-12'))]), [])
    expect(writesOf(plan)).toEqual([['adopt', 3]])
    expect(plan.steps).toEqual([{ kind: 'adopt', soldier_id: DAN, start_date: day('01-10'), end_date: day('01-12') }])
  })

  it('takes over a row that lies inside the leave and lists it apart, with the days it has', () => {
    const plan = planSheet([dan([leave('a', '01-09', '01-14')])], sheet([row(3, facts('01-10', '01-12'))]), [])
    expect(plan.writes).toEqual([{ kind: 'adopt_days', row: 3, leave_id: 'a', facts: facts('01-09', '01-14') }])
    expect(plan.steps).toEqual([{ kind: 'adopt_days', soldier_id: DAN, start_date: day('01-09'), end_date: day('01-14'), from: { start_date: day('01-10'), end_date: day('01-12') } }])
  })

  it('gives the row of the same days to its leave, and only then a row that lies inside', () => {
    const plan = planSheet([dan([leave('long', '01-09', '01-20'), leave('exact', '01-10', '01-12')])], sheet([row(3, facts('01-10', '01-12')), row(4, facts('01-15', '01-16'))]), [])
    expect(plan.writes.map(({ row: at, ...write }) => [at, 'leave_id' in write ? write.leave_id : null])).toEqual([[3, 'exact'], [4, 'long']])
  })

  it('never takes over a row that was refused, nor one that waits', () => {
    for (const status of ['rejected', 'other'] as const) {
      const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, facts('01-10', '01-12', status))]), [])
      expect(writesOf(plan)).toEqual([['add', 62]])
    }
  })

  it('never takes over a row of another person, one that is longer than the leave or one that is another leave’s', () => {
    const plan = planSheet(
      [dan([leave('a', '01-10', '01-12')])],
      sheet([row(3, facts('01-10', '01-12', 'approved', 'אחר')), row(4, facts('01-10', '01-13')), row(5, facts('01-10', '01-12'), 'x')]),
      [],
    )
    expect(writesOf(plan)).toEqual([['add', 62]])
  })

  it('writes nothing of a leave that takes nobody away or that lies outside the board', () => {
    expect(planSheet([dan([leave('a', '01-10', '01-12', false), leave('b', '04-01', '04-03')])], sheet([]), []).writes).toEqual([])
  })

  it('writes a leave that reaches over the edge of the board with all its days', () => {
    expect(planSheet([dan([leave('a', '03-08', '03-20')])], sheet([]), []).writes).toMatchObject([{ kind: 'add', facts: facts('03-08', '03-20') }])
  })

  it('says when there is no empty row left, and writes what still fits', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12'), leave('b', '02-01', '02-04')])], sheet([], { free: [500] }), [])
    expect(writesOf(plan)).toEqual([['add', 500]])
    expect(plan.is_full).toBe(true)
  })
})

describe('planSheet: what changed in the app (D-600)', () => {
  const was = facts('01-10', '01-12')

  it('moves the row of a leave that moved', () => {
    const plan = planSheet([dan([leave('a', '01-11', '01-15')])], sheet([row(3, was, 'a')]), [last('a', was)])
    expect(plan.writes).toEqual([{ kind: 'change', row: 3, leave_id: 'a', facts: facts('01-11', '01-15') }])
    expect(plan.steps).toEqual([{ kind: 'change', soldier_id: DAN, start_date: day('01-11'), end_date: day('01-15'), from: { start_date: day('01-10'), end_date: day('01-12') } }])
    expect(plan.written).toEqual([last('a', facts('01-11', '01-15'))])
  })

  it('cuts a leave in two: its row shrinks and the rest is a row of its own', () => {
    const long = facts('01-10', '01-20')
    const plan = planSheet([dan([leave('a', '01-10', '01-12'), leave('b', '01-16', '01-20')])], sheet([row(3, long, 'a')]), [last('a', long)])
    expect(writesOf(plan)).toEqual([['change', 3], ['add', 62]])
  })

  it('refuses the row of a leave that no longer counts, deletes none, and gives the same row back when it counts again', () => {
    const gone = planSheet([dan([leave('a', '01-10', '01-12', false)])], sheet([row(3, was, 'a')]), [last('a', was)])
    expect(gone.writes).toEqual([{ kind: 'cancel', row: 3, leave_id: 'a', facts: { ...was, status: 'rejected' } }])
    const back = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, { ...was, status: 'rejected' }, 'a')]), gone.written)
    expect(back.writes).toEqual([{ kind: 'change', row: 3, leave_id: 'a', facts: was }])
  })

  it('writes the new name of the sheet in the rows that are the app’s', () => {
    const before = facts('01-10', '01-12', 'approved', 'דני גל')
    expect(planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, before, 'a')]), [last('a', before)]).writes).toEqual([{ kind: 'change', row: 3, leave_id: 'a', facts: was }])
  })

  it('finds its row by its id wherever it was moved to', () => {
    expect(writesOf(planSheet([dan([leave('a', '01-11', '01-12')])], sheet([row(40, was, 'a')]), [last('a', was)]))).toEqual([['change', 40]])
  })

  it('carries out a run that was cut after it wrote: nothing is written twice', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(62, was, 'a')], { free: [63] }), [])
    expect(plan.writes).toEqual([])
    expect(plan.written).toEqual([last('a', was)])
  })

  it('knows as its own what it was writing when it was cut, whether it was written or not', () => {
    const sending = facts('01-10', '01-15')
    for (const found of [was, sending]) {
      const plan = planSheet([dan([leave('a', '01-10', '01-18')])], sheet([row(3, found, 'a')]), [{ ...last('a', was), sending }])
      expect(writesOf(plan)).toEqual([['change', 3]])
      expect(plan.differences).toEqual([])
      expect(plan.written).toEqual([last('a', facts('01-10', '01-18'))])
    }
  })

  it('leaves what is remembered of who it does not speak of now', () => {
    expect(planSheet([], sheet([]), [last('z', was)]).written).toEqual([last('z', was)])
  })
})

describe('planSheet: what a person changed in the sheet (D-600)', () => {
  const was = facts('01-10', '01-12')
  const edited = facts('01-10', '01-14')

  it('leaves a row of ours that someone edited, and tells of it, also once the app changed too', () => {
    for (const now of [leave('a', '01-10', '01-12'), leave('a', '01-11', '01-12'), leave('a', '01-10', '01-12', false)]) {
      const plan = planSheet([dan([now])], sheet([row(3, edited, 'a')]), [last('a', was)])
      expect(plan.writes).toEqual([])
      expect(plan.differences).toEqual([{ kind: 'row', soldier_id: DAN, leave_id: 'a', start_date: now.start_date, end_date: now.end_date, found: edited }])
      expect(plan.written).toEqual([last('a', was)])
    }
  })

  it('goes on by itself once both say the same', () => {
    expect(planSheet([dan([leave('a', '01-10', '01-14')])], sheet([row(3, edited, 'a')]), [last('a', was)])).toMatchObject({ writes: [], differences: [], written: [last('a', edited)] })
  })

  it('does not write again a row that someone deleted, and tells of it', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([]), [last('a', was)])
    expect(plan.writes).toEqual([])
    expect(plan.differences).toMatchObject([{ kind: 'row', found: null }])
  })

  it('sees a deleted row where a sort carried the id beside another person', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, facts('01-10', '01-12', 'approved', 'אחר'), 'a')]), [last('a', was)])
    expect(plan.writes).toEqual([])
    expect(plan.differences).toMatchObject([{ kind: 'row', found: null }])
  })

  it('goes by the row it wrote when its id stands twice', () => {
    expect(planSheet([dan([leave('a', '01-10', '01-12')])], sheet([row(3, edited, 'a'), row(9, was, 'a')]), [last('a', was)])).toMatchObject({ writes: [], differences: [] })
  })

  it('writes over all of it for a soldier someone asked to, and refuses what else takes them away', () => {
    const plan = planSheet(
      [dan([leave('a', '01-10', '01-12')], { is_overruled: true })],
      sheet([row(3, edited, 'a'), row(4, facts('02-01', '02-02')), row(5, facts('01-11', '01-11')), row(6, facts('02-05', '02-06', 'other')), row(7, facts('02-01', '02-02', 'approved', 'אחר'))], {
        people: [{ row: 5, name: 'דן גל', is_marked: false }],
      }),
      [last('a', was)],
    )
    expect(writesOf(plan)).toEqual([['change', 3], ['reject', 4]])
    expect(plan.marks).toEqual([{ row: 5, soldier_id: DAN }])
    expect(plan.differences).toEqual([])
    expect(planSheet([dan([leave('a', '01-10', '01-12')], { is_overruled: true })], sheet([]), [last('a', was)]).writes).toMatchObject([{ kind: 'add' }])
  })
})

describe('planSheet: the people (D-600)', () => {
  const bare = { people: [{ row: 5, name: 'דן גל', is_marked: false }] }

  it('sets a soldier as there on every day once, and asks when someone took it off', () => {
    const plan = planSheet([dan([], { is_marked: false })], sheet([], bare), [])
    expect(plan).toMatchObject({ marks: [{ row: 5, soldier_id: DAN }], steps: [{ kind: 'mark', soldier_id: DAN }], marked: [DAN] })
    expect(planSheet([dan([])], sheet([], bare), [])).toMatchObject({ marks: [], differences: [{ kind: 'unmarked', soldier_id: DAN }], marked: [DAN] })
  })

  it('writes nothing of a soldier whose name is gone, and says so', () => {
    const plan = planSheet([dan([leave('a', '01-10', '01-12')])], sheet([], { people: [] }), [last('a', facts('01-10', '01-12'))])
    expect(plan).toMatchObject({ writes: [], marks: [], differences: [{ kind: 'name_gone', soldier_id: DAN }], written: [last('a', facts('01-10', '01-12'))] })
  })
})
