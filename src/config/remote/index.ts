// How the remote data adapter reaches the command gateway (D-201, D-204), and hears other devices' writes (D-348).

export const REMOTE = {
  /** Path of the `commands` server function under the backend URL (Supabase Edge Functions). */
  commandsPath: '/functions/v1/commands',
  /** Path of Supabase Auth under the backend URL (D-207). */
  authPath: '/auth/v1',
  /** A call that has not answered by then fails as `unavailable`. */
  requestTimeoutMs: 20_000,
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
} as const
