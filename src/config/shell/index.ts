import { z } from 'zod'

// The shell of the new interface (D-454, D-455): its four destinations, the pages a destination opens over itself,
// and the measures of "היום" and of the floating bar.

/** The destinations of the tab bar, in the order it shows them (D-455). */
export const TAB_IDS = ['today', 'board', 'manage', 'me'] as const
export const TabId = z.enum(TAB_IDS)
export type TabId = z.infer<typeof TabId>

/** Where a bare address lands (D-455). */
export const DEFAULT_TAB: TabId = 'today'

/**
 * A page a destination opens over itself: the index of the tools, which only the two screens name (D-536); "בקשות לאישור" of "היום" (D-459); "הגדרות" of "ניהול" (D-456), and its designed
 * tools, "חיילים", "הצטרפות", "כללי נוכחות" and "הוספת חיילים" (D-482); "הסבב שלי", "כל הבקשות" and "העדפות" of "אני"
 * (D-488); the sync to the company's sheet, of "ניהול" too (D-600); the permissions, of "ניהול" too (D-612); and the notifications of "היום", which its bell opens on a phone (D-523).
 */
export const PAGE_IDS = ['requests', 'tools', 'settings', 'soldiers', 'joins', 'rules', 'add_soldiers', 'rotation', 'my_requests', 'preferences', 'notifications', 'sheet', 'access'] as const
export const PageId = z.enum(PAGE_IDS)
export type PageId = z.infer<typeof PageId>

/** The tab each page belongs to; a page shows only on its tab. */
export const PAGE_TABS = {
  requests: 'today',
  tools: 'manage',
  settings: 'manage',
  soldiers: 'manage',
  joins: 'manage',
  rules: 'manage',
  add_soldiers: 'manage',
  rotation: 'me',
  my_requests: 'me',
  preferences: 'me',
  notifications: 'today',
  sheet: 'manage',
  access: 'manage',
} as const satisfies Record<PageId, TabId>

/**
 * The page a page returns to (D-482): "הוספת חיילים" opens over "חיילים", so closing it goes back there, not to the index.
 * Absent: the destination's first screen.
 */
export const PAGE_PARENTS: Partial<Readonly<Record<PageId, PageId>>> = { add_soldiers: 'soldiers' }

/** The two lists of the people's screen: what waits for an answer, and everyone. */
export type PeopleListId = 'requests' | 'people'

/**
 * The pilot in two screens (D-536): the calendar says when and the people say who. The same destinations and pages are
 * read another way: what waits is a list of the people's screen, and what is there to set up opens over either screen and
 * closes back to it.
 */
export const TWO_SCREENS = {
  tabs: ['board', 'manage'],
  home: 'board',
  /** The lists of the people's screen, in the order of their titles; it opens on the first (D-540). */
  lists: ['requests', 'people'],
  /** The list a page names, so that whoever links to what waits reaches it. */
  list: 'requests',
  /** How many of a person's requests their row shows before the rest are asked for. */
  shownRequests: 5,
  /** The pages that open over whichever screen is in sight. */
  over: ['tools', 'settings', 'soldiers', 'joins', 'rules', 'add_soldiers', 'preferences', 'sheet', 'access'],
  /** Where a page over a page goes back to. */
  parents: { settings: 'tools', soldiers: 'tools', joins: 'tools', rules: 'tools', preferences: 'tools', add_soldiers: 'soldiers', sheet: 'tools', access: 'tools' },
} as const satisfies {
  readonly tabs: readonly TabId[]
  readonly home: TabId
  readonly lists: readonly PeopleListId[]
  readonly list: PageId
  readonly shownRequests: number
  readonly over: readonly PageId[]
  readonly parents: Partial<Record<PageId, PageId>>
}

/** Whose calendar shows (D-536): everyone in sight, or the reader alone. */
export const BOARD_WHO = ['all', 'me'] as const
export const BoardWho = z.enum(BOARD_WHO)
export type BoardWho = z.infer<typeof BoardWho>

/** The pages that take the tab bar's place, as a temporary full screen does (the handoff's placement map). */
export const FULL_SCREEN_PAGES: readonly PageId[] = ['add_soldiers']

export const TODAY = {
  /** The days of a soldier's strip, today first (D-454). */
  stripDays: 14,
  /** How far ahead the next move of a soldier is looked for, in days (D-522). */
  moveDays: 60,
  /** The hour each part of the day starts at, for the greeting (D-522). */
  partsFrom: { morning: 5, noon: 12, evening: 17, night: 22 },
  /** The day columns of the commander block, today first. */
  unitDays: 7,
  /** The most rows a card shows before its door to the rest (D-459). */
  cardRows: 3,
  /**
   * How long "איתך היום" waits after a change to leaves before it asks again, so the changes of a busy moment cost every
   * soldier who has the card open one read, not one per change (D-479).
   */
  withMeRefreshMs: 30_000,
} as const

/** "ניהול" and its pages (D-482). */
export const MANAGE = {
  /** The days of a person row's dots, today first (the handoff's "7 dots"). */
  rowDays: 7,
} as const

export const SHELL = {
  /** How far, in pixels, the page scrolls one way before the tab bar folds or returns. */
  barScrollPx: 12,
  /** How far, in pixels, the page is scrolled before the top blur band shows. */
  bandFromPx: 4,
  /** How far, in pixels, a list that starts at the top is scrolled before its title gives way to the capsule (OI-399). */
  titleCollapsePx: 24,
  /** How long a toast stays, in milliseconds; an action in it lives as long. */
  toastMs: 6000,
  /**
   * The views over a held board tab (D-566), in pixels: the first row's middle above the tab's, from row to row, how far under
   * the row it points at a finger stands, how far beside them it may go, and how little is no movement at all.
   */
  views: { firstPx: 72, stepPx: 50, fingerPx: 32, asidePx: 150, stillPx: 12 },
  /** The side of a tab's icon, in pixels (D-454). */
  tabIconPx: 26,
  /** The side of a destination's icon in the side rail of a wide screen, where its name stands under it (D-491). */
  railIconPx: 22,
  /** The stroke of a tab's icon: heavier on the tab in sight, and heaviest on the action circle's "+". */
  tabStroke: { idle: 1.8, active: 2.2, action: 2.4 },
  /** The side of the corner circle's icon, in pixels. */
  cornerIconPx: 20,
} as const
