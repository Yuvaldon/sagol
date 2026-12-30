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

/**
 * The device store's keys (D-197): conveniences of one screen, each kept per signed-in soldier under
 * `<key>.<soldier id>`. Never data, never a permission.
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
  /** The install offer after sign-in was answered, by installing or by "not now" (D-274). */
  installAnswered: `${STORAGE_PREFIX}.install-answered`,
  /** Where the testing tools' button was left (D-507). */
  testingTools: `${STORAGE_PREFIX}.testing-tools`,
  /** The units drawer shows the tree as a chart, not a list (D-318). */
  unitsChart: `${STORAGE_PREFIX}.units-chart`,
} as const

export type DeviceKey = (typeof DEVICE_KEYS)[keyof typeof DEVICE_KEYS]

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS]
