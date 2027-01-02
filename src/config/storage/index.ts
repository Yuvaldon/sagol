// Names of browser-side stores. Application data lives in IndexedDB (D-021); web storage
// holds only the development identity (D-006), the Google session (D-207), whom an administrator looks as (D-507) and the
// conveniences of one device (D-197). Modules allowed to use web storage are
// listed in scripts/guardrails.config.ts.

const STORAGE_PREFIX = 'sagol'

/** IndexedDB database of the local data adapter. */
export const INDEXED_DB_NAME = STORAGE_PREFIX

/** `BroadcastChannel` carrying committed writes between tabs (ChangeFeed). */
export const CHANGE_FEED_CHANNEL = `${STORAGE_PREFIX}.changes`

/** `localStorage` keys. */
export const STORAGE_KEYS = {
  /** The signed-in identity of the local auth provider (D-006). */
  localIdentity: `${STORAGE_PREFIX}.local-identity`,
  /** The Supabase Auth session of the Google provider: its tokens, kept by the auth client (D-207). */
  googleSession: `${STORAGE_PREFIX}.google-session`,
  /** The soldier an administrator looks at the app as, for this tab only: `sessionStorage` (D-507). */
  viewAs: `${STORAGE_PREFIX}.view-as`,
} as const

/** The scope of what is the whole device's and no soldier's. */
export const WHOLE_DEVICE = 'device'

/**
 * The device store's keys (D-197): conveniences of one screen, each kept per signed-in soldier under
 * `<key>.<soldier id>`, or `<key>.<WHOLE_DEVICE>` where it is asked before anyone is known. Never data, never a permission.
 */
export const DEVICE_KEYS = {
  /** The day report without the reasons: its switch, turned off (D-194, D-504). */
  dayReportWithoutReasons: `${STORAGE_PREFIX}.day-report-without-reasons`,
  /** The unit the day report was last opened for (D-504). */
  dayReportUnit: `${STORAGE_PREFIX}.day-report-unit`,
  /** Focus mode, kept on this device (D-301, D-480). */
  focusMode: `${STORAGE_PREFIX}.focus-mode`,
  /** The height of a row on a phone's timeline (D-511). */
  rowSize: `${STORAGE_PREFIX}.row-size`,
  /** Where one's own presence rests on everyone's calendar (D-592). */
  ownRest: `${STORAGE_PREFIX}.own-rest`,
  /** The view the board was last seen in, which a request opens it in (D-587). */
  boardView: `${STORAGE_PREFIX}.board-view`,
  /** The install offer after sign-in was answered, by installing or by "not now" (D-274). */
  installAnswered: `${STORAGE_PREFIX}.install-answered`,
  /** The invitation to notifications at entry was answered on this phone, by a yes or by "not now" (D-575). */
  notificationsAnswered: `${STORAGE_PREFIX}.notifications-answered`,
  /** Where the testing tools' button was left (D-507). */
  testingTools: `${STORAGE_PREFIX}.testing-tools`,
  /** The units drawer shows the tree as a chart, not a list (D-318). */
  unitsChart: `${STORAGE_PREFIX}.units-chart`,
  /** Light, dark or the device's, as the app was last shown here: the page opens in it before the app runs (D-581). */
  appearance: `${STORAGE_PREFIX}.appearance`,
} as const

export type DeviceKey = (typeof DEVICE_KEYS)[keyof typeof DEVICE_KEYS]

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]

/**
 * What a phone keeps of the last time the app was open (D-543), so it opens on what was there and not on a loading screen.
 * One record, in a database of its own, gone at sign-out.
 */
export const LAST_KNOWN = {
  database: `${STORAGE_PREFIX}.last-known`,
  store: 'last-known',
  /** How long after an answer arrives it is kept, so a screen's answers are kept together. */
  keepAfterMs: 1_500,
  /** Older than this it is not shown: what it says of who is where would mislead. */
  maxAgeMs: 7 * 24 * 60 * 60 * 1_000,
  /** How often at most the lists a phone keeps whole are read again while the app is open (D-578). */
  rereadAfterMs: 10 * 60 * 1_000,
} as const

/** What was done with no connection and waits on this phone to be sent (D-579). In a database of its own, gone at sign-out. */
export const OUTBOX = {
  database: `${STORAGE_PREFIX}.outbox`,
  store: 'outbox',
  /** An act the server hasn't answered by then goes on by itself, and the screen doesn't wait for it. */
  patienceMs: 4_000,
  /** An act that was not served though there is a connection is sent again after this long. */
  againMs: 10_000,
} as const
