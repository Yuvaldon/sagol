import type { CalendarDate, SoldierId } from '@contracts'
import type { BoardModel } from './hooks'
import type { BoardLeave } from './leaves'
import { rowPresence } from './presence'
import type { BoardSoldierItem } from './rows'
import type { BoardEntry } from './views'

// Who leaves, who returns and what waits on a day (D-517): one rule, read by the calendar and by the movements alike, so
// the two never disagree. An absence is the approved leaves of a soldier that touch, taken as one: it leaves on its first
// day and returns on its last, and where one leave ends and the next begins nobody moves. A request that waits is never
// among who leaves: it stands apart until it is answered. One that was declined moves nobody either: where a list shows it,
// it stands last, once, on the day it was to begin (D-537). Pure.

/** What the days are read from: the board's rows and leaves. */
export interface DaySource extends Pick<BoardModel, 'days' | 'items' | 'leaves' | 'approved'> {
  /** The requests that were declined, for a list that shows them. */
  readonly declined?: ReadonlyMap<SoldierId, readonly BoardLeave[]>
}

/** A soldier of the board, once however many groups name them, with the absences their approved leaves make. */
export interface BoardPerson {
  readonly item: BoardSoldierItem
  /** The leaves the board shows, by first day. */
  readonly leaves: readonly BoardLeave[]
  /** Every approved leave, whatever the leave conditions show. */
  readonly approved: readonly BoardLeave[]
  readonly declined: readonly BoardLeave[]
  /** The first days and the last days of the absences. */
  readonly starts: ReadonlySet<CalendarDate>
  readonly ends: ReadonlySet<CalendarDate>
  readonly inView: (day: CalendarDate) => boolean
}

export type DayGroupKind = 'waiting' | 'leaving' | 'returning' | 'declined'

/** One soldier's leave as a day has it. */
export interface DayEvent {
  readonly entry: BoardEntry
  /** The absence ends the day it starts: it is listed once, as leaving. */
  readonly sameDay: boolean
  /** One of the round's: it says nothing more than whose turn it is, so its row gives no reason. */
  readonly ordinary: boolean
}

/** A row of a day: a soldier, or the soldiers whose ordinary leaves start, or end, together. */
export interface DayRow {
  readonly key: string
  readonly events: readonly DayEvent[]
}

export interface DayGroup {
  readonly kind: DayGroupKind
  readonly rows: readonly DayRow[]
}

/** On which of its days a request that waits is listed: on each one it covers, or on the first alone. */
export type WaitingOn = 'covered' | 'first'

const NONE: ReadonlyMap<never, never> = new Map<never, never>()
const NO_LEAVES: readonly BoardLeave[] = []

export function boardPeople(source: DaySource): BoardPerson[] {
  const places = new Map(source.days.map((day, index) => [day, index] as const))
  const seen = new Set<SoldierId>()
  return source.items.flatMap((item) => {
    if (item.kind === 'group' || seen.has(item.soldier.id)) return []
    seen.add(item.soldier.id)
    const approved = source.approved.get(item.soldier.id) ?? NO_LEAVES
    const { absences } = rowPresence(approved, NONE)
    const inView = (day: CalendarDate) => {
      const place = places.get(day)
      return place !== undefined && item.inScope[place] === true
    }
    return [
      {
        item,
        leaves: source.leaves.get(item.soldier.id) ?? NO_LEAVES,
        approved,
        declined: source.declined?.get(item.soldier.id) ?? NO_LEAVES,
        starts: new Set(absences.map((absence) => absence.start_date)),
        ends: new Set(absences.map((absence) => absence.end_date)),
        inView,
      },
    ]
  })
}

function entryOf(person: BoardPerson, leave: BoardLeave): BoardEntry {
  const { soldier, rank, unit } = person.item
  return { leave, soldier, rank, unit }
}

function eventOf(person: BoardPerson, leave: BoardLeave, sameDay: boolean): DayEvent {
  return { entry: entryOf(person, leave), sameDay, ordinary: leave.layer === 'round' }
}

function covers(leave: BoardLeave, day: CalendarDate): boolean {
  return leave.start_date <= day && leave.end_date >= day
}

/** An approved leave that takes its soldier away. */
function away(leave: BoardLeave): boolean {
  return leave.status === 'approved' && leave.effect === 'unavailable'
}

/** The leave that names a soldier when several could: the one with a reason, a request, before the round's. */
function telling(leaves: readonly BoardLeave[]): BoardLeave | undefined {
  return leaves.find((leave) => leave.layer === 'request') ?? leaves[0]
}

function eventsOf(people: readonly BoardPerson[], day: CalendarDate, kind: DayGroupKind, waiting: WaitingOn): DayEvent[] {
  return people.flatMap((person) => {
    if (!person.inView(day)) return []
    if (kind === 'declined') return person.declined.filter((leave) => leave.start_date === day).map((leave) => eventOf(person, leave, false))
    const event = (leave: BoardLeave | undefined, sameDay = false) => (leave === undefined ? [] : [eventOf(person, leave, sameDay)])
    if (kind === 'waiting') {
      return event(telling(person.leaves.filter((leave) => leave.status === 'pending' && (waiting === 'first' ? leave.start_date === day : covers(leave, day)))))
    }
    const starts = person.starts.has(day)
    const ends = person.ends.has(day)
    if (kind === 'leaving') return starts ? event(telling(person.leaves.filter((leave) => away(leave) && leave.start_date === day)), ends) : []
    return ends && !starts ? event(telling(person.leaves.filter((leave) => away(leave) && leave.end_date === day))) : []
  })
}

/** A group's rows: a request, and a leave with a reason, each alone; the ordinary leaves of the day together, last. */
function rowsOf(kind: DayGroupKind, events: readonly DayEvent[]): DayRow[] {
  const each = kind === 'waiting' || kind === 'declined'
  const alone = each ? events : events.filter((event) => !event.ordinary)
  const together = each ? [] : events.filter((event) => event.ordinary)
  return [
    ...alone.map((event) => ({ key: event.entry.leave.id, events: [event] })),
    ...(together.length === 0 ? [] : [{ key: together.length === 1 ? (together[0]?.entry.leave.id ?? kind) : kind, events: together }]),
  ]
}

const ORDER = ['waiting', 'leaving', 'returning', 'declined'] as const

/** A day's groups, in their order: what waits for an answer, who leaves, who returns, what was declined. A group with nothing is absent. */
export function dayEvents(people: readonly BoardPerson[], day: CalendarDate, waiting: WaitingOn): DayGroup[] {
  return ORDER.map((kind) => ({ kind, rows: rowsOf(kind, eventsOf(people, day, kind, waiting)) })).filter((group) => group.rows.length > 0)
}

/** Whose turn begins or ends on the day (D-536): its groups with nothing but the round's own leaves in them. */
export function dayTurns(people: readonly BoardPerson[], day: CalendarDate): DayGroup[] {
  return dayEvents(people, day, 'covered').flatMap(({ kind, rows }) => {
    const turns = rows
      .map((row) => ({ ...row, events: row.events.filter((event) => event.ordinary && event.entry.leave.status === 'approved') }))
      .filter((row) => row.events.length > 0)
    return turns.length === 0 ? [] : [{ kind, rows: turns }]
  })
}

export interface DayRest {
  readonly present: readonly BoardSoldierItem[]
  /** Who is away and neither left nor returned that day, each with the leave that says why. */
  readonly home: readonly DayEvent[]
}

/** Everyone a day does not list as moving. Counted from every approved leave, whatever the conditions show (D-133). */
export function dayRest(people: readonly BoardPerson[], day: CalendarDate): DayRest {
  const present: BoardSoldierItem[] = []
  const home: DayEvent[] = []
  for (const person of people) {
    if (!person.inView(day) || person.starts.has(day) || person.ends.has(day)) continue
    const leave = telling(person.approved.filter((held) => away(held) && covers(held, day)))
    if (leave === undefined) present.push(person.item)
    else home.push(eventOf(person, leave, false))
  }
  return { present, home }
}

export interface MovementsOfDay {
  readonly day: CalendarDate
  readonly groups: readonly DayGroup[]
}

/** The days on which someone moves, or asks to from that day; today always, so the list has where to open. */
export function movementDays(people: readonly BoardPerson[], days: readonly CalendarDate[], today: CalendarDate): MovementsOfDay[] {
  return days.map((day) => ({ day, groups: dayEvents(people, day, 'first') })).filter(({ day, groups }) => groups.length > 0 || day === today)
}

/** A leave over the days of one week, and the line it takes there. */
export interface WeekLane {
  readonly entry: BoardEntry
  /** The places in the week of its first and last day. */
  readonly first: number
  readonly last: number
  readonly lane: number
  /** It began before the week, or goes on after it. */
  readonly before: boolean
  readonly after: boolean
}

/** What a week of the calendar draws: a leave with a reason and what waits. The ordinary leaves are the regular state. */
export function weekLanes(people: readonly BoardPerson[], week: readonly CalendarDate[]): WeekLane[] {
  const [start] = week
  const end = week.at(-1)
  if (start === undefined || end === undefined) return []
  const drawn = people
    .flatMap((person) =>
      person.leaves
        .filter((leave) => (leave.layer === 'request' || leave.status === 'pending') && leave.start_date <= end && leave.end_date >= start)
        .flatMap((leave) => {
          const held = week.flatMap((day, index) => (covers(leave, day) && person.inView(day) ? [index] : []))
          const first = held[0]
          const last = held.at(-1)
          return first === undefined || last === undefined ? [] : [{ entry: entryOf(person, leave), first, last }]
        }),
    )
    .toSorted((a, b) => a.entry.leave.start_date.localeCompare(b.entry.leave.start_date) || b.entry.leave.end_date.localeCompare(a.entry.leave.end_date))
  const lanes: WeekLane[] = []
  for (const each of drawn) {
    let lane = 0
    while (lanes.some((held) => held.lane === lane && held.first <= each.last && held.last >= each.first)) lane += 1
    lanes.push({ ...each, lane, before: each.entry.leave.start_date < start, after: each.entry.leave.end_date > end })
  }
  return lanes
}

/** How many of a day's leaves have no line of their own, when `lines` fit in its cell. */
export function moreOn(lanes: readonly WeekLane[], day: number, lines: number): number {
  return lanes.filter((held) => held.lane >= lines && held.first <= day && held.last >= day).length
}
