// The company's sheet the approved leaves are written to (D-600): its own words, as its owner named them, and how often it is
// read. Its columns are found by these headers, so one that was moved is found and one that is gone stops everything.

export const COMPANY_SHEET = {
  /** The list of requests: what the app writes to. */
  requests: {
    tab: 'בקשות',
    /** The row of its headers, counted from 1. */
    headerRow: 1,
    headers: { name: 'שם', start: 'מתאריך', end: 'עד תאריך', type: 'סוג', reason: 'פירוט הבקשה', status: 'סטטוס' },
    /** The app's own column, added at the end when it is not there. */
    idHeader: 'מזהה סגול',
    statuses: { approved: 'אושרה', rejected: 'נדחתה' },
    /** What a row of the app says the leave is, and all that it says of why. */
    type: 'יציאה',
    reason: 'יציאה',
  },
  /** The board, all formulas but its list of people: what people look at, and what the app compares itself to. */
  board: {
    tab: 'שיבוץ',
    headerRow: 4,
    headers: { name: 'שם', fixedDays: 'ימים קבועים בשבוע' },
    /** Every day of the week: whoever has it is there on each day no request says otherwise. */
    everyDay: 'אבגדהוש',
    /** What a day may begin with. */
    days: { present: 'ב', home: 'ח', leave: 'י' },
    /** A day of someone who was not called up. */
    notCalledUp: '–',
  },
  /** How many runs follow each other when changes keep coming, before the next knock takes it from there. */
  maxRounds: 3,
  /** One run at a time: one that was cut lets go by itself after this long. */
  leaseMs: 120_000,
  /** How often the job knocks, in minutes; repeated in `scripts/sheet-knock.sql`. */
  knockMinutes: 5,
  /** A knock sooner than this after the last reading does nothing. */
  knockGapMs: 200_000,
  /** A last reading older than this no longer says that the two are equal. */
  staleMs: 900_000,
  /** How often an open screen asks how it stands: a run that stopped says nothing. */
  askAgainMs: 300_000,
  requestTimeoutMs: 20_000,
  /** How long to wait before asking again a service that is busy or down. */
  retryWaitsMs: [1_000, 3_000, 9_000],
} as const
