export const DOM = {
  rootElementId: 'root',
  /**
   * What keeps a finger to itself on a surface a finger drags (D-500): what is typed into, a slider, or an element that
   * asks for it with `data-sheet-drag="off"`.
   */
  keepsFinger: 'input, textarea, select, [contenteditable="true"], [role="slider"], [data-sheet-drag="off"]',
  /** The calendar's weeks, which the split measures the month's least height by (D-501). */
  calendarWeeks: '[data-weeks]',
  /** The calendar's selected day, which the split keeps in sight while the month is shorter than its weeks (D-501). */
  selectedDay: '[aria-pressed="true"]',
  /** What a row opens in its place, and what is folding back (D-517). */
  unfold: '[data-unfold]',
  folding: '[data-folding]',
  /** A row with a quick answer, closed or open (D-498), and what else keeps a finger that goes sideways from the day it is in (D-590). */
  swipes: '[data-swipes]',
  keepsSideways: '[data-side-drag="off"], [data-unfold] button, [data-unfold] a',
  /** The two days a swipe of the timeline stops at (D-561). */
  fence: '[data-fence]',
  /** A group of a day's rows, under its heading (D-517). */
  dayGroup: '[data-group]',
  /** A drawer that floats over the foot of a phone's screen (D-521). */
  floatingSheet: '[data-floating-sheet]',
} as const

/** Code that is fetched as it is needed (D-210, D-543). */
export const DEFERRED = {
  /** How long after code did not arrive it may be asked for again: whoever opened it is told first. */
  againMs: 1000,
} as const
