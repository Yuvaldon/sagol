// Notifications (D-352, D-354): how far back the in-app updates reach, and how many pushes one command sends.

export const NOTIFICATIONS = {
  /** The "עדכונים" section shows the updates of this many days back (D-352). */
  updatesDays: 30,
  /**
   * An answer is news only this long after it was given (D-529): the seconds of its "ביטול" on the screen (`SHELL.toastMs`),
   * and two more for the taking back to reach the server.
   */
  answerHoldMs: 8_000,
  /** A request that starts within this many days from today is told at once; a later one waits for the summary (D-571). */
  soonDays: 1,
  /**
   * Whether each kind of notification is chosen on its own (D-358). Off, there is one switch for the phone, and whoever has it on
   * hears of both kinds (D-589): the screens show no choice of a kind, and one that was saved as off reads as on.
   */
  perKind: false,
  /** The hour of the day, in the organization's time, of the summary of what still waits for an answer (D-572). */
  summaryHour: 20,
  /** A summary that did not go out on its hour still goes within this many hours; the job knocks every hour (D-572). */
  summaryWindowHours: 2,
  /** One command sends at most this many pushes, to stay inside the free plan's CPU per call (D-354). */
  maxPushesPerCommand: 150,
  /** A push the service could not deliver within this many seconds is dropped: a day-old update is in the app (D-411). */
  pushTtlSeconds: 86_400,
  /** RFC 8030 urgency: a leave update is shown to the soldier, so the service wakes the phone for it (D-411). */
  pushUrgency: 'high',
  /**
   * The VAPID token a push carries is valid this long (RFC 8292 allows at most a day). The server signs one per push, so
   * an hour covers any delivery delay without leaving a long-lived token in a push service's logs (D-435).
   */
  pushVapidTokenSeconds: 3_600,
  /**
   * Sign-out waits this long for the device's unsubscribe, then signs out anyway (D-358, D-433): a push service that
   * hangs never keeps a soldier signed in. The server's and the browser's unsubscribe leave together (D-438).
   */
  signOutUnsubscribeTimeoutMs: 4_000,
} as const
