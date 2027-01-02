import { z } from 'zod'
import type { PropertyDataType } from '@contracts'

// Ids of the view engines that can fill the central viewport (D-023). The registry in `ui`
// maps each id to an engine; the active id lives in the URL. The order is the view switcher's (the handoff's board
// spec, §2): the calendar, the timeline, the movements (`list`, a row per day), and the table.

export const VIEW_IDS = ['calendar', 'timeline', 'list', 'table'] as const

export const ViewId = z.enum(VIEW_IDS)
export type ViewId = z.infer<typeof ViewId>

/**
 * The view shown when the URL names none, by the device (D-074, D-290, D-463): the timeline from `md` for planning, the
 * calendar on a phone, where the gaps show first.
 */
export const DEFAULT_VIEW_BY_DEVICE = { desktop: 'timeline', phone: 'calendar' } as const satisfies Readonly<Record<'desktop' | 'phone', ViewId>>

/** The views a phone does not offer: the table is for a wide screen (D-463). */
export const DESKTOP_ONLY_VIEWS = ['table'] as const satisfies readonly ViewId[]

/**
 * The board of the new interface (the handoff's board spec, D-480), in days, pixels and milliseconds.
 */
export const BOARD = {
  /** The requests a month cell names before "+N" (§1.10). */
  cellBars: 3,
  /** The movements: the days read before and after the anchor, and how many more a scroll to either end adds, up to
   *  `DATE_WINDOW.maxDays` in all. */
  movements: { before: 14, after: 42, step: 28 },
  /** How long a finger holds a day before it starts a range, and how far it may wander meanwhile (§3). */
  holdMs: 450,
  holdTolerancePx: 8,
  /** How far a finger travels before a move is a swipe: between months, between stops, or to reveal a row's actions. */
  swipePx: 40,
  /**
   * How far apart or together two fingers end, as a share of where they started, for the release of a pinch to step the
   * range (D-501); short of it the days spring back.
   */
  pinchStep: 1.25,
  /** The share of the room under the head that the calendar's day panel takes when the split is open (D-501). */
  daySplit: 0.5,
  /**
   * The timeline (D-480, D-491): the name column, the narrowest day before the days scroll sideways, and the ranges a
   * pinch steps through, narrowest first (OI-399). A wide screen's name column is wider, for a name and its rank.
   */
  timeline: { nameColumnPx: 124, wideNameColumnPx: 176, minDayPx: 24, pinchRanges: ['week', 'month', 'rotation'] },
  /**
   * A phone's timeline (D-511, D-539): the days in sight when it opens, upright and on its side, which are also the most it shows, and
   * the fewest two fingers reach; a row's three heights with the height of their bars, and how much lower what waits stands
   * inside one; and how long the scroll rests before it is sure to stand on a whole day.
   */
  phone: {
    days: 14,
    /** The phone on its side (D-511): twice the days, at much the same width. */
    sidewaysDays: 28,
    closestDays: 3,
    rows: { dense: { rowPx: 28, barPx: 14 }, regular: { rowPx: 36, barPx: 16 }, roomy: { rowPx: 44, barPx: 18 } },
    restMs: 140,
    /**
     * How much of the screen the day opened on the timeline takes (D-596), in percent: what it opens on, and how far its edge is moved by a
     * finger. Let go under `closes` it closes, and over `raises`, upright, it takes the screen up to the dates.
     */
    split: {
      upright: { opens: 40, least: 20, most: 50, closes: 13, raises: 62 },
      /** Narrower than `least` a row of the day has no room for its own days. */
      sideways: { opens: 35, least: 28, most: 50, closes: 18, raises: 100 },
      step: 5,
    },
  },
  /**
   * The days a phone's timeline holds around those in sight (D-511): whole weeks each way from the first of them, and
   * how near an end the days in sight come before others are read. Within `DATE_WINDOW.maxDays`.
   */
  reach: { weeksBefore: 8, weeksAfter: 12, nearDays: 28 },
  /**
   * A phone's calendar (D-518), in pixels: a week once the day has risen, the air above the day, and a leave in a cell as
   * a name in the month and as a line above the day: how far under the cell's top the first stands, how far apart two
   * are, and how high each is. At most `names` of them to a cell, and `morePx` for the count of the rest.
   */
  calendar: {
    weekPx: 40,
    gapPx: 6,
    names: 2,
    morePx: 13,
    /** The air above a day's number, in the month and above the day. */
    airPx: { month: 4, day: 1 },
    name: { topPx: 33, stepPx: 21, heightPx: 18 },
    line: { topPx: 28, stepPx: 5, heightPx: 4 },
    /**
     * The calendar of the pilot's two screens (D-536): its weeks are a little higher over the day, so the ground of a chosen day
     * shows around its number, and up to `most` one-line names stand in a tall cell. `words` is for what a request says in two
     * lines, where the week has room for it.
     */
    events: {
      weekPx: 48,
      airPx: { month: 6, day: 5 },
      name: { topPx: 38, stepPx: 21, heightPx: 18 },
      words: { topPx: 38, stepPx: 35, heightPx: 32 },
      /** A name and the count of the rest in the lower weeks of a month that stands beside its day (D-594). */
      beside: { topPx: 33, stepPx: 19 },
      line: { topPx: 31, stepPx: 4, heightPx: 3 },
      most: 5,
      /** How many thin lines a low week holds; the rest go with the words. */
      low: 3,
    },
    slopPx: 6,
    flickPxPerMs: 0.35,
  },
} as const

/**
 * The swipe row (D-498, D-516), its feel in one place: the owner tunes it by finger. A drag starts once the finger has
 * moved `slopPx` more sideways than up or down, and never within `edgePx` of the screen's sides, where the phone's own
 * "back" lives. Let go past `openShare` of the buttons' room, or faster than `flickPxPerMs`, the row stays open; past all
 * of the room it gives `give` of the rest. `roomPx` is what the circles take (D-516): 44 each, 6 between two, 8 before the row.
 */
export const SWIPE_ROW = { slopPx: 6, edgePx: 24, openShare: 0.5, flickPxPerMs: 0.35, give: 0.15, roomPx: { one: 52, two: 102 } } as const

/**
 * The date window (D-103, D-211): a week by default, and at most this many days, from a link or a rotation. A rotation
 * that is longer, or has no end yet, shows its first `maxDays` days.
 */
export const DATE_WINDOW = { days: 7, maxDays: 186 } as const

/** The kinds of date window the range picker offers (D-211, D-383); the navigator steps by the chosen one. */
export const RANGE_KINDS = ['day', 'week', 'two_weeks', 'four_weeks', 'month', 'rotation'] as const
export const RangeKind = z.enum(RANGE_KINDS)
export type RangeKind = z.infer<typeof RangeKind>

/** How many weeks a span of weeks holds, from the week's first day (D-383). */
export const WEEK_SPANS = { week: 1, two_weeks: 2, four_weeks: 4 } as const satisfies Partial<Record<RangeKind, number>>
export type WeekSpanKind = keyof typeof WEEK_SPANS

/** The kind when the URL names none and holds no free window. */
export const DEFAULT_RANGE_KIND = 'week' satisfies RangeKind

/** The heights of a row on a phone's timeline, the one it opens on first (D-511, G7). */
export const ROW_SIZES = ['dense', 'regular', 'roomy'] as const
export const RowSize = z.enum(ROW_SIZES)
export type RowSize = z.infer<typeof RowSize>

/**
 * Where one's own presence rests on a day of everyone's calendar, the one it rests in first (D-592): a strip at the top of the day, one under its
 * number, or the head of the day, which fades.
 */
export const OWN_RESTS = ['strip', 'under', 'head'] as const
export const OwnRest = z.enum(OWN_RESTS)
export type OwnRest = z.infer<typeof OwnRest>

/**
 * What the board's rows can be sorted by (D-214): the name, the command rank, the seniority on the window's first day,
 * the unit, the approved days away in the window, and who is present today (D-511). The grouping is its own option (D-452).
 */
export const BOARD_SORT_KEYS = ['name', 'rank', 'seniority', 'unit', 'absent', 'present'] as const
export const BoardSortKey = z.enum(BOARD_SORT_KEYS)
export type BoardSortKey = z.infer<typeof BoardSortKey>

/** The board's order when the URL names none: by name, as a person looks for one (D-511, G9). */
export const DEFAULT_BOARD_SORT_KEY: BoardSortKey = 'name'

/**
 * What the board can group its rows by besides a tag category (D-452): nothing, the unit (D-105), or the command rank.
 */
export const BOARD_GROUP_KEYS = ['none', 'unit', 'rank'] as const
export const BoardGroupKey = z.enum(BOARD_GROUP_KEYS)
export type BoardGroupKey = z.infer<typeof BoardGroupKey>

/**
 * The table's own columns (D-214): its rows are leaves, so it can also sort by them, in the URL's `sort` and `order`.
 * The board ignores them; the table's soldier and unit columns write the board's sort rules (D-313).
 */
export const TABLE_SORT_KEYS = ['type', 'from', 'to', 'days', 'status'] as const
export const TableSortKey = z.enum(TABLE_SORT_KEYS)
export type TableSortKey = z.infer<typeof TableSortKey>

export const SORT_ORDERS = ['asc', 'desc'] as const
export const SortOrder = z.enum(SORT_ORDERS)
export type SortOrder = z.infer<typeof SortOrder>

/** The direction a key sorts in when the URL names none (D-214): the most senior first, the most days away first. */
export const DEFAULT_SORT_ORDER: Readonly<Record<BoardSortKey, SortOrder>> = {
  name: 'asc',
  rank: 'desc',
  seniority: 'desc',
  unit: 'asc',
  absent: 'desc',
  present: 'desc',
}

/** The direction a table column sorts in when the URL names none (D-214). */
export const DEFAULT_TABLE_SORT_ORDER: SortOrder = 'asc'

/**
 * The soldier properties the board can sort by (D-313): the types with an order. A select sorts by its options' order;
 * a multi-select and a reference have none.
 */
export const SORTABLE_PROPERTY_TYPES = ['text', 'number', 'date', 'boolean', 'select'] as const satisfies readonly PropertyDataType[]

/** Dragging on the timeline (D-143, D-144), in CSS pixels and milliseconds. */
export const TIMELINE_DRAG = {
  /** How far a pointer travels before a press becomes a drag; anything shorter opens the leave. */
  thresholdPx: 4,
  /** The inner end of a bar that moves its first or last day. */
  handlePx: 8,
  /** How long a finger holds still on the board before it picks a mark or a day up. */
  holdMs: 450,
  /** How far a finger may wander while it holds. */
  holdTolerancePx: 8,
  /** Near the edge of the board, the grid scrolls sideways by up to this much per frame. */
  edgeZonePx: 40,
  edgeStepPx: 12,
} as const
