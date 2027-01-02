import { LEAVE_SHEET } from '@config'
import { DeploymentId, LeaveId, LeaveTypeGroupId, LeaveTypeId, SoldierId, type LeaveType, type LeaveTypeGroup } from '@contracts'
import { describe, expect, it } from 'vitest'
import {
  allowsDay,
  commonFirst,
  newRequest,
  pressedDay,
  requestIssues,
  requestPlan,
  requestTimes,
  requestTypes,
  requestUntil,
  startedRequest,
  steppedEvery,
  toRequestInput,
  weekFits,
  withRepeats,
  withRhythmOf,
  type RequestValues,
  type RoundEndOf,
} from './request'

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const TURNS = LeaveTypeGroupId.parse(uuid(1))
const OUT = LeaveTypeGroupId.parse(uuid(2))
const GROUPS = [
  { id: TURNS, is_rotation_leave: true, archived_at: null, sort_order: 0 },
  { id: OUT, is_rotation_leave: false, archived_at: null, sort_order: 1 },
] as unknown as LeaveTypeGroup[]
const type = (n: number, more: Partial<LeaveType> = {}) =>
  ({ id: LeaveTypeId.parse(uuid(10 + n)), group_id: OUT, archived_at: null, availability_effect: 'unavailable', requires_reason: false, sort_order: n, name: String(n), ...more }) as LeaveType
const YAEL = SoldierId.parse(uuid(101))
const IDO = SoldierId.parse(uuid(102))
const ROUND = DeploymentId.parse(uuid(200))
const TYPE = type(1)

const inRound = () => ({ deployment_id: ROUND, issues: [] })
const endsOn =
  (...ends: readonly (readonly [SoldierId, string | null])[]): RoundEndOf =>
  (soldierId) =>
    ends.find(([id]) => id === soldierId)?.[1] ?? null
const ENDS = endsOn([YAEL, '2026-12-30'], [IDO, '2026-12-10'])

/** Wednesday 18.11 to Saturday 21.11, as in the approved drawing. */
const asked = (more: Partial<RequestValues> = {}): RequestValues => ({ ...newRequest([YAEL], TYPE.id, { start: '2026-11-18', end: '2026-11-21' }), ...more })

describe('what may be asked for (D-536, D-544)', () => {
  it('offers what takes a soldier away and is asked for: no turn, no duty at the base, nothing archived', () => {
    const types = [type(4), type(1, { group_id: TURNS }), type(2, { availability_effect: 'available' }), type(3, { archived_at: '2027-01-01T10:00:00.000Z' }), type(0)]
    expect(requestTypes(GROUPS, types).map((one) => one.name)).toEqual(['0', '4'])
  })

  it('puts first what the unit asks for most, and counts a leave read twice once', () => {
    const leave = (n: number, of: LeaveType) => ({ id: LeaveId.parse(uuid(300 + n)), leave_type_id: of.id })
    const types = [type(0), type(1), type(2), type(3)]
    const leaves = [leave(1, type(2)), leave(2, type(2)), leave(3, type(3)), leave(3, type(3)), leave(3, type(3))]
    expect(commonFirst(types, leaves).map((one) => one.name)).toEqual(['2', '3', '0', '1'])
  })
})

describe('its days on the month', () => {
  it('opens as one day, and a press ends it', () => {
    const one = newRequest([YAEL], TYPE.id, { start: '2026-11-18', end: '2026-11-18' })
    expect(one.end).toBeNull()
    expect(pressedDay(one, 'end', '2026-11-21').values).toMatchObject({ start: '2026-11-18', end: '2026-11-21' })
  })

  it('starts over from a day before it, and after a new first day asks for the last', () => {
    expect(pressedDay(asked(), 'end', '2026-11-16')).toMatchObject({ values: { start: '2026-11-16', end: null }, part: 'end' })
    expect(pressedDay(asked(), 'start', '2026-11-25')).toMatchObject({ values: { start: '2026-11-25', end: null }, part: 'end' })
  })

  it('lets go of the day it comes back until, once its days pass that day', () => {
    const until = asked({ repeats: true, until: '2026-11-30' })
    expect(pressedDay(until, 'start', '2026-11-25').values.until).toBe('2026-11-30')
    expect(pressedDay(until, 'end', '2026-12-02').values.until).toBeNull()
    expect(pressedDay(until, 'start', '2026-12-02').values.until).toBeNull()
  })

  it('offers no day that has passed, and no end to the repetition before the first time is over', () => {
    expect(allowsDay(asked(), 'end', '2026-11-10', '2026-11-11')).toBe(false)
    expect(allowsDay(asked(), 'end', '2026-11-11', '2026-11-11')).toBe(true)
    expect(allowsDay(asked(), 'until', '2026-11-20', '2026-11-11')).toBe(false)
    expect(allowsDay(asked(), 'until', '2026-11-21', '2026-11-11')).toBe(true)
  })
})

describe('coming back', () => {
  it('comes back every week until the end of the soldier’s own round', () => {
    const weekly = withRepeats(asked(), true)
    expect(requestUntil(weekly, ENDS)).toEqual({ day: '2026-12-30', roundEnd: true })
    expect(requestTimes(weekly, ENDS).map((time) => time.start)).toEqual(['2026-11-18', '2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16', '2026-12-23'])
  })

  it('comes back every so many days until a day that was chosen, and never past it', () => {
    const often = { ...withRhythmOf(withRepeats(asked(), true), 'days'), until: '2026-12-24' }
    expect(often.every_days).toBe(14)
    expect(requestTimes(often, ENDS)).toEqual([
      { start: '2026-11-18', end: '2026-11-21' },
      { start: '2026-12-02', end: '2026-12-05' },
      { start: '2026-12-16', end: '2026-12-19' },
    ])
  })

  it('has no end of its own with no round: one is asked for', () => {
    const plan = requestPlan(withRepeats(asked(), true), inRound, endsOn())
    expect(requestUntil(withRepeats(asked(), true), endsOn())).toEqual({ day: null, roundEnd: false })
    expect(plan).toEqual({ leaves: [], issues: [{ path: ['until'], code: 'required' }] })
  })

  it('never runs into itself', () => {
    const long = withRepeats(asked({ end: '2026-11-27' }), true)
    expect(weekFits(long)).toBe(false)
    expect(long.rhythm).toBe('days')
    const short = withRhythmOf(withRepeats(asked({ every_days: 4 }), true), 'days')
    expect(steppedEvery(short, -1).every_days).toBe(4)
    expect(steppedEvery(short, 1).every_days).toBe(5)
    expect(pressedDay(short, 'end', '2026-11-23').values.every_days).toBe(6)
  })
})

describe('the leaves it becomes', () => {
  it('asks for each soldier until the end of their own round', () => {
    const both = withRepeats(asked({ soldier_ids: [YAEL, IDO] }), true)
    expect(requestUntil(both, ENDS)).toEqual({ day: null, roundEnd: true })
    const plan = requestPlan(both, inRound, ENDS)
    expect(plan.issues).toEqual([])
    expect([YAEL, IDO].map((id) => plan.leaves.filter((leave) => leave.soldier_id === id).length)).toEqual([6, 3])
  })

  it('holds a platoon that leaves every week, and refuses more than one request can hold', () => {
    const platoon = Array.from({ length: 18 }, (_, n) => SoldierId.parse(uuid(400 + n)))
    const weekly = withRepeats(asked({ soldier_ids: platoon }), true)
    const plan = requestPlan(weekly, inRound, () => '2027-02-28')
    expect(plan.issues).toEqual([])
    expect(plan.leaves).toHaveLength(18 * 15)
    const many = requestPlan({ ...weekly, until: '2028-02-28' }, inRound, ENDS)
    expect(many.issues).toContainEqual({ path: ['until'], code: 'too_big' })
    const daily = requestPlan({ ...withRepeats(asked({ end: null }), true), rhythm: 'days', every_days: 1, until: '2027-11-18' }, inRound, ENDS)
    expect(LEAVE_SHEET.maxLeaves).toBe(60)
    expect(daily.issues).toEqual([{ path: ['until'], code: 'too_big' }])
  })

  it('says what stands in its way: nobody, days outside the round, a reason that is missing', () => {
    expect(requestPlan(asked({ soldier_ids: [] }), inRound, ENDS).issues).toEqual([{ path: ['soldier_ids'], code: 'required' }])
    const outside = () => ({ deployment_id: null, issues: [{ path: ['end_date'], code: 'outside_rotation' as const }] })
    expect(requestPlan(asked(), outside, ENDS).issues).toEqual([{ path: ['start'], code: 'outside_rotation' }])
    expect(requestIssues(asked(), type(1, { requires_reason: true }))).toMatchObject([{ path: ['reason'] }])
    expect(requestIssues(asked({ reason: ' ' }), TYPE)).toEqual([])
    expect(requestIssues(asked(), null)).toEqual([{ path: ['leave_type_id'], code: 'required' }])
  })

  it('is sent as leaves of their own, with the words as they were written', () => {
    const input = toRequestInput(asked({ reason: ' טיול ' }), requestPlan(asked(), inRound, ENDS), true)
    expect(input).toMatchObject({ as_approved: true, leaves: [{ soldier_id: YAEL, deployment_id: ROUND, leave_type_id: TYPE.id, start_date: '2026-11-18', end_date: '2026-11-21', reason: ' טיול ' }] })
  })
})

describe('what the form opens with', () => {
  const offer = { today: '2026-11-11', soldiers: [{ id: YAEL }, { id: IDO }], selfOnly: false, self: YAEL, types: [TYPE] }

  it('takes the days and the soldiers of the draft, of those who may be asked for', () => {
    expect(startedRequest(offer, { soldier_id: IDO, start_date: '2026-11-18', end_date: '2026-11-21' })).toMatchObject({ soldier_ids: [IDO], leave_type_id: TYPE.id, start: '2026-11-18', end: '2026-11-21' })
    expect(startedRequest({ ...offer, soldiers: [{ id: YAEL }] }, { soldier_ids: [IDO, YAEL] }).soldier_ids).toEqual([YAEL])
  })

  it('begins today, for nobody, and for the reader who asks for themself alone', () => {
    expect(startedRequest(offer, null)).toMatchObject({ soldier_ids: [], start: '2026-11-11', end: null })
    expect(startedRequest({ ...offer, selfOnly: true }, null).soldier_ids).toEqual([YAEL])
  })
})
