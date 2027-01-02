import { DEFAULT_TAB, FEATURE_IDS, PAGE_PARENTS, PAGE_TABS, TWO_SCREENS, type PageId, type PeopleListId, type TabId } from '@config'
import type { CalendarDate, LeaveId, PermissionCheck, Soldier, SoldierId } from '@contracts'
import { LEAVE_PERMISSIONS } from '@domain'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useQuickAction } from '../home/quickAction'
import { grantModuleChecks } from '../access/hooks'
import { REVIEW_CHECKS } from '../accounts/hooks'
import { leaveCreationChecks, useLeaveCreation } from '../leaves/hooks'
import { CHECK_LIST as SETUP_CHECK_LIST } from '../organization/setup'
import { checkOn } from '../permissions/checks'
import { useCanAnswers, useModuleCheckList } from '../permissions/hooks'
import { TRANSFER_CHECK_LIST } from '../transfer/hooks'
import { useSoldiers } from '../roster/hooks'
import { useSession } from '../session/hooks'
import { useFeature } from '../runtime/features'
import { selectedDayChange } from '../view-state/boardDay'
import { leftJump } from '../view-state/jump'
import { useRotationScope } from '../view-state/rotation'
import { useChangeSearch, useWorkspaceSearch, type WorkspaceSearch } from '../view-state/search'

// The shell of the new interface (D-455): where the actor is among its destinations, and which of them their
// permissions open. No role's name is read: "לוח" is for who reads the leaves of a soldier other than themself, and the
// action circle is for who may request a leave for themself while a rotation takes requests (D-218).

export interface ShellPlace {
  /** The destination in the URL; "היום" when it names none. */
  readonly tab: TabId
  /** The page open over the destination; NULL with none, and for a page of another destination. */
  readonly page: PageId | null
  /** The leave a notification led to: the page opens its row (D-523). */
  readonly request: LeaveId | null
  /** The request it led to is open: the address holds it no more. */
  forgetRequest(): void
  /** Moves to a destination, on its first screen. */
  openTab(tab: TabId): void
  /** Shows one of the lists of the people's screen (D-540). */
  openList(list: PeopleListId): void
  /** Opens a page, on the destination it belongs to. */
  openPage(page: PageId): void
  /** Opens the notifications as a page, and closes the panel an older address of them names (D-523). */
  openNotices(): void
  /** Opens the list a notification's leave lives in, on its row. Closing it goes back to the notifications (D-523). */
  openNotice(page: PageId, request: LeaveId): void
  /** Closes the page: back to the page it opened over, else to the destination's first screen. */
  closePage(): void
  /**
   * Opens the board on a day, selected (the handoff's board spec, §1.13: a day column of the commander's block). Where the
   * new board of a phone is on, that is its calendar, which holds the day itself (D-521).
   */
  openBoardOn(day: CalendarDate): void
}

const NOTICES: PageId = 'notifications'

/** What an address says of the board itself: its view, its dates, its order and its conditions. */
const BOARD_PARAMS = ['view', 'from', 'to', 'range', 'rotation', 'sorts', 'sort', 'order', 'group', 'filter', 'leaves', 'saved'] as const satisfies readonly (keyof WorkspaceSearch)[]

/** Whether the address names something of the board: a link to a view of it is a link to the board. */
function namesBoard(search: WorkspaceSearch): boolean {
  return BOARD_PARAMS.some((param) => search[param] !== undefined)
}

/** How a destination is written: "היום" is the address that names none, unless the address names the board. */
function tabParam(tab: TabId, search: WorkspaceSearch): TabId | undefined {
  return tab === DEFAULT_TAB && !namesBoard(search) ? undefined : tab
}

const OVER: readonly PageId[] = TWO_SCREENS.over
const SCREENS: readonly TabId[] = TWO_SCREENS.tabs
const PARENTS: Partial<Readonly<Record<PageId, PageId>>> = TWO_SCREENS.parents

/** Where an address is, in the pilot's two screens or among the destinations of before. */
export interface PlaceRules {
  /** The destination and the page an address names. */
  readonly read: (search: WorkspaceSearch) => { readonly tab: TabId; readonly page: PageId | null }
  /** What opening a destination, or a page, writes. */
  readonly toTab: (tab: TabId, search: WorkspaceSearch) => Partial<WorkspaceSearch>
  readonly toPage: (page: PageId, search: WorkspaceSearch) => Partial<WorkspaceSearch>
  /** The page a page goes back to; absent for a destination's first screen. */
  readonly parentOf: (page: PageId) => PageId | undefined
}

export const DESTINATIONS: PlaceRules = {
  read: (search) => {
    // A page names its destination: a link to it opens there, whatever else the address holds.
    const tab = search.tab ?? (search.page !== undefined ? PAGE_TABS[search.page] : namesBoard(search) ? 'board' : DEFAULT_TAB)
    return { tab, page: search.page !== undefined && PAGE_TABS[search.page] === tab ? search.page : null }
  },
  toTab: (tab, search) => ({ tab: tabParam(tab, search), page: undefined }),
  toPage: (page, search) => ({ tab: tabParam(PAGE_TABS[page], search), page }),
  parentOf: (page) => PAGE_PARENTS[page],
}

const screenParam = (tab: TabId): TabId | undefined => (tab === TWO_SCREENS.home || !SCREENS.includes(tab) ? undefined : tab)

/**
 * The pilot's two screens (D-536): an address that names none is the calendar, a tool's page opens over whichever screen is
 * in sight, and a link to a page of before that is no more leads to the calendar.
 */
export const SCREENS_PLACE: PlaceRules = {
  read: (search) => {
    if (search.page === TWO_SCREENS.list) return { tab: PAGE_TABS.tools, page: search.page }
    return {
      tab: search.tab !== undefined && SCREENS.includes(search.tab) ? search.tab : TWO_SCREENS.home,
      page: search.page !== undefined && OVER.includes(search.page) ? search.page : null,
    }
  },
  // The people open on the first of their lists, whichever was in sight before (D-540).
  toTab: (tab) => ({ tab: screenParam(tab), page: tab === PAGE_TABS.tools ? TWO_SCREENS.list : undefined }),
  toPage: (page) =>
    OVER.includes(page) ? { page } : page === TWO_SCREENS.list ? { tab: PAGE_TABS.tools, page } : { tab: undefined, page: undefined },
  parentOf: (page) => PARENTS[page],
}

/** The list the people's screen shows (D-540): what waits where the address names it and the reader has it, else everyone. */
export function listInSight(page: PageId | null, lists: readonly PeopleListId[]): PeopleListId {
  return page === TWO_SCREENS.list && lists.includes(TWO_SCREENS.list) ? TWO_SCREENS.list : 'people'
}

/**
 * The destination and the page (D-455, D-459). An address that names no destination shows "היום", and the board when
 * it names a view, a range or a condition of it, so a link to a board still opens it. A change replaces the history
 * entry, as every view change does (D-332).
 */
export function useShellPlace(): ShellPlace {
  const search = useWorkspaceSearch()
  const change = useChangeSearch()
  const rules = useFeature(FEATURE_IDS.twoScreens) ? SCREENS_PLACE : DESTINATIONS
  const { tab, page } = rules.read(search)
  const request = page === null ? null : (search.request ?? null)
  const holdsDay = useFeature(FEATURE_IDS.phoneBoard)
  const openTab = useCallback(
    (next: TabId) => {
      change((current) => ({ ...leftJump(current), ...rules.toTab(next, current), people: undefined, request: undefined }))
    },
    [change, rules],
  )
  const openList = useCallback(
    (list: PeopleListId) => {
      change({ tab: PAGE_TABS.tools, page: list === TWO_SCREENS.list ? TWO_SCREENS.list : undefined, people: undefined, request: undefined })
    },
    [change],
  )
  const openPage = useCallback(
    (next: PageId) => {
      change((current) => ({ ...rules.toPage(next, current), request: undefined }))
    },
    [change, rules],
  )
  const openNotices = useCallback(() => {
    change((current) => ({ ...rules.toPage(NOTICES, current), panel: undefined, entity: undefined, request: undefined }))
  }, [change, rules])
  const forgetRequest = useCallback(() => {
    change({ request: undefined })
  }, [change])
  const openNotice = useCallback(
    (next: PageId, request: LeaveId) => {
      change((current) => ({ ...rules.toPage(next, current), request }))
    },
    [change, rules],
  )
  const openBoardOn = useCallback(
    (day: CalendarDate) => {
      change((current) => ({ tab: 'board', page: undefined, ...(holdsDay ? { view: 'calendar' as const } : {}), ...selectedDayChange(current, day, null) }))
    },
    [change, holdsDay],
  )
  // A page opened over another returns to it (D-482); the list's options live only while its page does.
  const closePage = useCallback(() => {
    change((current) => {
      if (current.request !== undefined) return { ...rules.toPage(NOTICES, current), request: undefined }
      const parent = current.page === undefined ? undefined : rules.parentOf(current.page)
      return { page: parent, people: parent === 'soldiers' ? current.people : undefined }
    })
  }, [change, rules])
  return useMemo(
    () => ({ tab, page, request, forgetRequest, openTab, openList, openPage, openNotices, openNotice, closePage, openBoardOn }),
    [tab, page, request, forgetRequest, openTab, openList, openPage, openNotices, openNotice, closePage, openBoardOn],
  )
}

/**
 * Whoever is looked as next starts where they would (D-507): the first screen, as an address that says nothing opens it,
 * with no panel, page or view of the board that the one before had opened. A reload stays where it was.
 */
export function useStartOverWith(viewed: SoldierId | null): void {
  const change = useChangeSearch()
  const last = useRef(viewed)
  useEffect(() => {
    if (last.current === viewed) return
    last.current = viewed
    change((current) => Object.fromEntries(Object.keys(current).map((key) => [key, undefined])))
  }, [viewed, change])
}

export interface ShellAccess {
  /**
   * Whether every answer has arrived, those behind the rows of "ניהול" and the request cards included; until then
   * no optional destination shows, so a reload on one of them never shows another first.
   */
  readonly ready: boolean
  /** "לוח": the actor reads the leaves of a soldier other than themself, or holds that over a unit. */
  readonly board: boolean
  /** The action circle: the actor may request a leave for themself, and a rotation that has not ended takes requests (D-266). */
  readonly requestsForSelf: boolean
  /** "בקשות לאישור" and its page: the actor approves a soldier other than themself, and a rotation takes requests (D-120, D-218). */
  readonly approvals: boolean
}

const NO_CHECKS: readonly PermissionCheck[] = []
const NO_SOLDIERS: readonly Soldier[] = []

/** Reading the leaves of some unit (D-362): who holds it reads the leaves of others, also before another soldier exists. */
const A_UNIT: PermissionCheck = { permission: LEAVE_PERMISSIONS.view, target: { kind: 'some_unit' } }

/** Whether every one of the questions has its answer. Asked with the list its own hook asks, so the answer is shared. */
function useAllKnown(checks: readonly PermissionCheck[]): boolean {
  const { known } = useCanAnswers(checks)
  return checks.every(known)
}

export function useShellAccess(): ShellAccess {
  const session = useSession()
  const own = session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
  const soldiers = useSoldiers()
  const seen = soldiers.status === 'ready' ? soldiers.value : null
  const checks = useMemo(
    () =>
      seen === null
        ? NO_CHECKS
        : [A_UNIT, ...seen.filter((soldier) => soldier.id !== own).map((soldier) => checkOn(LEAVE_PERMISSIONS.view, soldier.id))],
    [seen, own],
  )
  const { can, known } = useCanAnswers(checks)
  // The same questions the rows of "ניהול" and the request surfaces ask, so their answers are the ones waited for.
  const visible = seen ?? NO_SOLDIERS
  const creation = useLeaveCreation(visible)
  const creationChecks = useMemo(() => leaveCreationChecks(visible), [visible])
  const grantChecks = useMemo(() => grantModuleChecks(visible), [visible])
  const creationKnown = useAllKnown(creationChecks)
  const grantsKnown = useAllKnown(grantChecks)
  const modulesKnown = useAllKnown(useModuleCheckList())
  const setupKnown = useAllKnown(SETUP_CHECK_LIST)
  const reviewKnown = useAllKnown(REVIEW_CHECKS)
  const transferKnown = useAllKnown(TRANSFER_CHECK_LIST)
  const rowsKnown = creationKnown && grantsKnown && modulesKnown && setupKnown && reviewKnown && transferKnown
  const action = useQuickAction()
  const scope = useRotationScope()
  const ready = session.status === 'ready' && soldiers.status !== 'loading' && checks.every(known) && rowsKnown && scope.ready
  return useMemo(
    () => ({
      ready,
      board: ready && checks.some(can),
      requestsForSelf: ready && action === 'new_leave',
      approvals: ready && creation.approvesOthers && scope.requests,
    }),
    [ready, checks, can, action, creation.approvesOthers, scope.requests],
  )
}
