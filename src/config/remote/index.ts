// How the remote data adapter reaches the command gateway (D-201, D-204), and hears other devices' writes (D-348).

export const REMOTE = {
  /** Path of the `commands` server function under the backend URL (Supabase Edge Functions). */
  commandsPath: '/functions/v1/commands',
  /** Path of Supabase Auth under the backend URL (D-207). */
  authPath: '/auth/v1',
  /** A call that has not answered by then fails as `unavailable`. */
  requestTimeoutMs: 20_000,
  /**
   * Two requests that write at the same moment: the database lets one through, and the other is run again after each of
   * these in turn, in milliseconds. Each is longer than the last, so the first has time to finish; after the last one the
   * request answers `unavailable`.
   */
  lostRaceWaitsMs: [20, 60, 180, 540],
  /** While the server is not reached, how long until the app asks again whether it is (D-578); each time twice as long, up to `askAtMostMs`. */
  askAgainMs: 2_000,
  askAtMostMs: 60_000,
  /** Path of Supabase Realtime under the backend URL: the socket that carries live changes (D-348). */
  realtimePath: '/realtime/v1',
  /** The broadcast event a committed write is announced under, on its organization's private topic. */
  liveEvent: 'changes',
  /**
   * Prefix of an identity's own private topic, followed by its auth user id (D-437): a signed-in identity with no live
   * account hears there the answer to its own link request. Repeated in the migration that admits it.
   */
  identityTopicPrefix: 'identity:',
  /** Request header carrying the calling adapter's origin id, so it ignores the announcement of its own write. */
  originHeader: 'x-sagol-origin',
  /** Request header naming the soldier an administrator looks as (D-507). A server that does not offer it refuses the call. */
  viewAsHeader: 'x-sagol-view-as',
  /**
   * Reads asked within this time of each other travel as one request (D-542): what a screen asks as it appears. Zero is
   * the end of the browser's present task, which adds no wait a person could notice.
   */
  gatherMs: 0,
  /** The most reads of one request; more go out as another beside it. */
  maxGathered: 64,
  /**
   * Where the server function runs: beside the database, whose region this is. Left to itself the function runs beside
   * the caller, and every statement of a call then crosses between the two regions (D-542).
   */
  functionRegion: 'eu-central-1',
  /** The function's own name for that choice, given in the address so that the browser's permission for it is kept. */
  functionRegionParameter: 'forceFunctionRegion',
  /** How long a browser may keep the permission to call the function, in seconds: two hours, the most any browser keeps. */
  preflightSeconds: 7_200,
} as const
