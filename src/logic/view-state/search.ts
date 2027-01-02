import { ARCHIVE_ENTITY, BoardSortKey, BoardWho, LINKED_ENTITY, DEFAULT_SORT_ORDER, NEW_ENTITY, PANEL_IDS, PanelId, PageId, QUICK_ENTRY, ROUND_ENTITY, ROUTES, RangeKind, SEARCH_PARAMS, SortOrder, TabId, TableSortKey, ViewId } from '@config'
import { AskedChange, CalendarDate, DeploymentId, FilterExpression, LeaveId, SavedViewId, SoldierId, UnitId } from '@contracts'
import { useNavigate, useRouter, useSearch } from '@tanstack/react-router'
import { useCallback, useMemo } from 'react'
import { z } from 'zod'
import { LeaveConditions } from './conditions'
import { BoardMark, DayPresence } from './boardMark'
import { NewLeaveDraft } from './draft'
import { isOverlayEntry, overlayState } from './overlay'
import { BoardGrouping } from './grouping'
import { PeopleOptions } from './peopleOptions'
import { SortRules, isDefaultSort } from './sort-rules'

// All view state lives in the URL (D-023): the view, the date window and its kind (D-211), the sort rules (D-313) and the table's sort (D-214), the board's grouping (D-452), the
// filter and the board's own conditions (D-132, D-133), the open panel, the presence day and the report's last day (D-134, D-193), a new leave's draft (D-143), the dashboard's unit and planned days (D-349) and the saved view the board came from (D-442). A
// value that is not valid here counts as absent: a URL never breaks the workspace, and it never gets
// anyone past the adapter.

const BoardSearchFields = z.object({
  [SEARCH_PARAMS.view]: ViewId.optional().catch(undefined),
  [SEARCH_PARAMS.from]: CalendarDate.optional().catch(undefined),
  [SEARCH_PARAMS.to]: CalendarDate.optional().catch(undefined),
  [SEARCH_PARAMS.range]: RangeKind.optional().catch(undefined),
  [SEARCH_PARAMS.rotation]: DeploymentId.optional().catch(undefined),
  [SEARCH_PARAMS.sorts]: SortRules.optional().catch(undefined),
  // A board key here is a link from before D-313; it is read as the sort rules below (OI-264).
  [SEARCH_PARAMS.sort]: z.union([TableSortKey, BoardSortKey]).optional().catch(undefined),
  [SEARCH_PARAMS.order]: SortOrder.optional().catch(undefined),
  [SEARCH_PARAMS.group]: BoardGrouping.optional().catch(undefined),
  [SEARCH_PARAMS.filter]: FilterExpression.optional().catch(undefined),
  [SEARCH_PARAMS.panel]: PanelId.optional().catch(undefined),
  [SEARCH_PARAMS.entity]: z
    .union([z.literal(NEW_ENTITY), z.literal(ARCHIVE_ENTITY), z.literal(ROUND_ENTITY), z.literal(LINKED_ENTITY), z.uuid()])
    .optional()
    .catch(undefined),
  [SEARCH_PARAMS.parent]: UnitId.optional().catch(undefined),
  [SEARCH_PARAMS.leaves]: LeaveConditions.optional().catch(undefined),
  // Who is present today, among the board's conditions (D-558).
  [SEARCH_PARAMS.presence]: DayPresence.optional().catch(undefined),
  [SEARCH_PARAMS.day]: CalendarDate.optional().catch(undefined),
  [SEARCH_PARAMS.until]: CalendarDate.optional().catch(undefined),
  [SEARCH_PARAMS.draft]: NewLeaveDraft.optional().catch(undefined),
  [SEARCH_PARAMS.mark]: BoardMark.optional().catch(undefined),
  // The dashboard's unit and "כולל מתוכנן" (D-349); its span is the window above.
  [SEARCH_PARAMS.unit]: UnitId.optional().catch(undefined),
  [SEARCH_PARAMS.planned]: z.literal(true).optional().catch(undefined),
  // The saved view the board was last put in (D-442); one the soldier does not hold is ignored where it is read.
  [SEARCH_PARAMS.saved]: SavedViewId.optional().catch(undefined),
  // The destination of the tab bar and the page open over it (D-455, D-459).
  [SEARCH_PARAMS.tab]: TabId.optional().catch(undefined),
  [SEARCH_PARAMS.page]: PageId.optional().catch(undefined),
  // The options of the list of "חיילים" (D-482).
  [SEARCH_PARAMS.people]: PeopleOptions.optional().catch(undefined),
  // The leave a notification led to (D-523).
  [SEARCH_PARAMS.request]: LeaveId.optional().catch(undefined),
  // Whose calendar shows, and the one soldier it is on (D-536).
  [SEARCH_PARAMS.who]: BoardWho.optional().catch(undefined),
  [SEARCH_PARAMS.person]: SoldierId.optional().catch(undefined),
})

/** What of the board decides who and which days it shows, and is set aside while it is on one request (D-587). */
const ASIDE = { filter: true, leaves: true, presence: true, who: true, person: true, mark: true, saved: true, from: true, to: true, range: true, rotation: true } as const
const SetAside = BoardSearchFields.pick(ASIDE)

const WorkspaceSearchFields = BoardSearchFields.extend({
  // The request the board was opened on, with the days it is drawn on (D-587).
  [SEARCH_PARAMS.jump]: z
    .object({ leave_id: LeaveId, soldier_id: SoldierId, start_date: CalendarDate, end_date: CalendarDate, asked: AskedChange.optional(), aside: SetAside })
    .optional()
    .catch(undefined),
})
type WorkspaceSearchFields = z.infer<typeof WorkspaceSearchFields>

/**
 * `sort` holds a leave column of the table. A link from before D-313 held a board key there, which is the board's one
 * sort rule, read so when the link names no `sorts` (D-324).
 */
function withBoardSort(search: WorkspaceSearchFields): Omit<WorkspaceSearchFields, 'sort'> & { sort?: TableSortKey | undefined } {
  const { sort, ...rest } = search
  const table = TableSortKey.safeParse(sort)
  if (table.success) return { ...rest, sort: table.data }
  const { order, ...others } = rest
  const board = BoardSortKey.safeParse(sort)
  if (!board.success || rest.sorts !== undefined) return board.success ? others : rest
  const sorts = [{ key: board.data, order: order ?? DEFAULT_SORT_ORDER[board.data] }]
  return isDefaultSort(sorts) ? others : { ...others, sorts }
}

/** The panel of the requests drawer's pending tab, removed in D-474: links made before still name it. */
const OLD_INBOX_PANEL = 'leave_inbox'

/**
 * A link to the old pending tab is read as the page of requests (D-474), which "היום" shows to who it is for and
 * drops for anyone else. A page the link names itself wins.
 */
function withOldInbox(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const search: Record<string, unknown> = { ...raw }
  if (search[SEARCH_PARAMS.panel] !== OLD_INBOX_PANEL) return raw
  const { [SEARCH_PARAMS.panel]: _panel, ...rest } = search
  return { ...rest, [SEARCH_PARAMS.page]: rest[SEARCH_PARAMS.page] ?? REQUESTS_PAGE }
}

const REQUESTS_PAGE: PageId = 'requests'

/** The panel of the drawer "שלי", removed in D-488: its requests are the page "כל הבקשות" of "אני" now. */
const OLD_MINE_PANEL = 'my_leaves'
const MY_REQUESTS_PAGE: PageId = 'my_requests'

/** A link to "שלי" opens "כל הבקשות", which names its own destination (D-488). A page the link names itself wins. */
function withOldMine(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const search: Record<string, unknown> = { ...raw }
  if (search[SEARCH_PARAMS.panel] !== OLD_MINE_PANEL) return raw
  const { [SEARCH_PARAMS.panel]: _panel, [SEARCH_PARAMS.entity]: _entity, [SEARCH_PARAMS.tab]: _tab, ...rest } = search
  return { ...rest, [SEARCH_PARAMS.page]: rest[SEARCH_PARAMS.page] ?? MY_REQUESTS_PAGE }
}

/**
 * The lists that became pages of "ניהול" (D-482): a link to the soldiers' list, to their quick entry or to the list of
 * join requests opens the page that replaced it. A link to one soldier or one request still opens its drawer.
 */
const OLD_LIST_PAGES: readonly { readonly panel: string; readonly entity: string | undefined; readonly page: PageId }[] = [
  { panel: PANEL_IDS.soldiers, entity: undefined, page: 'soldiers' },
  { panel: PANEL_IDS.soldiers, entity: QUICK_ENTRY, page: 'add_soldiers' },
  { panel: PANEL_IDS.accountLinks, entity: undefined, page: 'joins' },
]

function withOldLists(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw
  const search: Record<string, unknown> = { ...raw }
  const old = OLD_LIST_PAGES.find((list) => search[SEARCH_PARAMS.panel] === list.panel && search[SEARCH_PARAMS.entity] === list.entity)
  if (old === undefined) return raw
  const { [SEARCH_PARAMS.panel]: _panel, [SEARCH_PARAMS.entity]: _entity, [SEARCH_PARAMS.tab]: _tab, ...rest } = search
  return { ...rest, [SEARCH_PARAMS.page]: rest[SEARCH_PARAMS.page] ?? old.page }
}

/** The search params of the workspace route. `app` hands this to the router. */
export const WorkspaceSearch = z.preprocess((raw) => withOldLists(withOldMine(withOldInbox(raw))), WorkspaceSearchFields).transform(withBoardSort)
export type WorkspaceSearch = z.infer<typeof WorkspaceSearch>

/** The keys that are set aside while the board is on one request. */
export const ASIDE_PARAMS: readonly (keyof typeof ASIDE)[] = SetAside.keyof().options

/** The workspace search as it is now, validated. */
export function useWorkspaceSearch(): WorkspaceSearch {
  const raw = useSearch({ strict: false })
  return useMemo(() => WorkspaceSearch.parse(raw), [raw])
}

/** A change of the search: the params to set, or a function of the search as it is when the change is written. */
export type SearchChange = Partial<WorkspaceSearch> | ((current: WorkspaceSearch) => Partial<WorkspaceSearch>)

/**
 * Changes some params and keeps the others, in place of the current history entry: the back button leaves the
 * screen, it does not replay its view changes (D-332). Opening a panel where none is open is the one change that adds
 * an entry, the overlay's, which the back button consumes by closing it; an overlay's entry keeps its mark through the
 * changes made on it. A key set to `undefined` is removed.
 *
 * Each change is written over the router's search as it is when the change is made, never over the search this
 * render read: two changes in one gesture both land (OI-330, D-440).
 */
export function useChangeSearch(): (change: SearchChange) => void {
  const navigate = useNavigate()
  const router = useRouter()
  return useCallback(
    (change) => {
      const current = WorkspaceSearch.parse(router.latestLocation.search)
      const changes = typeof change === 'function' ? change(current) : change
      const next: WorkspaceSearch = { ...current, ...changes }
      const opens = current.panel === undefined && next.panel !== undefined && !isOverlayEntry(router.history.location)
      void navigate({ to: ROUTES.workspace, search: next, replace: !opens, state: opens ? overlayState() : true })
    },
    [navigate, router],
  )
}
