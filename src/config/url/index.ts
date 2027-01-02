// Names of the typed URL search params that hold all view state (D-023). Values are typed
// and validated by `logic` (view state); only the names live here.

export const SEARCH_PARAMS = {
  /** Active view id (`ViewId`). */
  view: 'view',
  /** First day of the visible date window, or the day a range kind is anchored on (ISO calendar date). */
  from: 'from',
  /** Last day of a free date window from an older link (ISO calendar date); a range kind ignores it (D-211). */
  to: 'to',
  /** The kind of the date window (`RangeKind`, D-211): a day, a week, a month or a whole rotation. */
  range: 'range',
  /** The rotation (a deployment id) of the "whole rotation" range (D-211). */
  rotation: 'rotation',
  /** The board's sort rules, in order: a key or a soldier property, each with its direction (D-313). */
  sorts: 'sorts',
  /** How the board groups its rows (D-452): by no key, the unit, the command rank or a tag category. Absent: the default. */
  group: 'group',
  /** A column of the table's leaves it is sorted by (`TableSortKey`, D-214, D-313). */
  sort: 'sort',
  /** The direction of that column's sort (`SortOrder`, D-214). */
  order: 'order',
  /** Active filter (a serialized `FilterExpression`). */
  filter: 'filter',
  /** Open drawer or sheet module. */
  panel: 'panel',
  /** Row opened inside that panel, or `NEW_ENTITY`. */
  entity: 'entity',
  /** Parent of a new unit (D-092). */
  parent: 'parent',
  /** The board's leave conditions: statuses and types (D-132). */
  leaves: 'leaves',
  /** Only who is present today on the board, or who is away (`DayPresence`, D-558). Absent: everyone. */
  presence: 'presence',
  /** The day of the present and absent lists (D-134), and of the broken rules in the rules panel (D-141). */
  day: 'day',
  /** The last day of the day report's span (D-193). Absent: the report is of one day. */
  until: 'until',
  /** The dashboard's unit (D-349). Absent: the actor's own unit, or the first they may read. */
  unit: 'unit',
  /** The dashboard's "כולל מתוכנן" (D-349): count the whole span, approved future leaves included. */
  planned: 'planned',
  /** The soldier and days a drag on the timeline marked for a new leave (D-143). */
  draft: 'draft',
  /** The soldier and the day marked on a phone's timeline (D-511); they fill the form that "+" opens. */
  mark: 'mark',
  /** The saved view the board was last put in, kept while the board drifts from it, to save the changes over (D-442). */
  saved: 'saved',
  /** The destination of the tab bar (`TabId`, D-455). Absent: "היום". */
  tab: 'tab',
  /** A page the destination opened over itself (`PageId`, D-459). */
  page: 'page',
  /** The options of the list of "חיילים": its sort, grouping, the inactive and the dots (D-482). Absent: the defaults. */
  people: 'people',
  /** The leave a notification led to, whose row its list opens; closing the list goes back to the notifications (D-523). */
  request: 'request',
  /** Whose calendar shows, in the pilot's two screens (`BoardWho`, D-536). Absent: everyone's, for who reads others. */
  who: 'who',
  /** The one soldier the calendar is on (D-536), over every other condition. */
  person: 'person',
  /** The request the board was opened on from the list of requests, and the board's own conditions, set aside meanwhile (D-587). */
  jump: 'jump',
} as const

export type SearchParamName = (typeof SEARCH_PARAMS)[keyof typeof SEARCH_PARAMS]

/** The history entry an open overlay pushed carries this key in its state, so the back button closes the overlay (D-332). */
export const OVERLAY_HISTORY_KEY = 'overlay'

/** The entry of a list that the board was opened from carries this key: where its open row stood, for the way back (D-587). */
export const LIST_PLACE_KEY = 'listPlace'
