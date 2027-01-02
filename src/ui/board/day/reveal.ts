import { DOM } from '@config'

// Where a row that opens in its place will stand (D-517), once it is open and whatever folds above it has folded: what a
// list needs to know to bring it into sight in the same movement.

export interface Revealed {
  /** The row's top inside the list's content. */
  readonly top: number
  /** Its height once open. */
  readonly height: number
  /** The height of all of the list's content once it is still. */
  readonly content: number
}

export function revealed(list: HTMLElement, row: HTMLElement): Revealed {
  const box = row.getBoundingClientRect()
  const panel = row.querySelector<HTMLElement>(DOM.unfold)
  const grows = panel === null ? 0 : (panel.firstElementChild?.scrollHeight ?? 0) - panel.offsetHeight
  const folds = [...list.querySelectorAll<HTMLElement>(DOM.folding)].filter((folding) => !row.contains(folding))
  const above = folds.filter((folding) => folding.getBoundingClientRect().top < box.top)
  const sum = (panels: readonly HTMLElement[]) => panels.reduce((total, folding) => total + folding.offsetHeight, 0)
  return {
    top: box.top - list.getBoundingClientRect().top + list.scrollTop - sum(above),
    height: box.height + grows,
    content: list.scrollHeight + grows - sum(folds),
  }
}

/** What a list shows now: how far it is scrolled, how high it is, and how much of it is covered at its two ends. */
export interface Window {
  readonly scrollTop: number
  readonly height: number
  readonly over: number
  readonly under: number
}

/** Whether the whole of a row that opens, with what it offers, can be seen where the list stands (D-569). */
export function fits({ top, height }: Pick<Revealed, 'top' | 'height'>, seen: Window): boolean {
  return top >= seen.scrollTop + seen.over && top + height <= seen.scrollTop + seen.height - seen.under
}

const FADE_PX = 44
const UNDER = '--under'

/** How much has gone under the heading that waits `line` pixels from the list's top: its soft edge is that strong. */
export function fadeUnder(list: HTMLElement, line: number): void {
  const top = list.getBoundingClientRect().top + line
  for (const group of list.querySelectorAll<HTMLElement>(DOM.dayGroup)) {
    // From the rows' own top: at rest they start at the line, and nothing is under the heading yet.
    const rows = (group.lastElementChild ?? group).getBoundingClientRect()
    if (rows.bottom < top) continue
    group.style.setProperty(UNDER, Math.max(0, Math.min(1, (top - rows.top) / FADE_PX)).toFixed(2))
    if (rows.top > top) return
  }
}

/** The same at the list's own top, where rows with no heading go under the line above the list. */
export function fadeTop(list: HTMLElement, edge: HTMLElement | null): void {
  edge?.style.setProperty(UNDER, Math.max(0, Math.min(1, list.scrollTop / FADE_PX)).toFixed(2))
}

/** The last of a day's rows, in pixels, over which its own words above them go too. */
const LAST_PX = 40
const LEFT = '--left'

/**
 * How much of each day is left under its words, which wait at the list's top: they go with the end of its last row, so a day
 * never stands there with nothing under it, as if it were empty (D-528). `line` is where the rows of a group pass under its
 * heading, and `dayLine` where they do on a day that has none.
 */
export function fadeDay(list: HTMLElement, days: readonly HTMLElement[], { line, dayLine }: { readonly line: number; readonly dayLine: number }): void {
  const top = list.getBoundingClientRect().top
  let whole = false
  for (const day of days) {
    if (whole) {
      day.style.removeProperty(LEFT)
      continue
    }
    const rows = day.lastElementChild
    if (rows === null) continue
    const box = rows.getBoundingClientRect()
    const last = Math.min(LAST_PX, box.height)
    const under = box.bottom - top - (rows.querySelector(DOM.dayGroup) === null ? dayLine : line)
    whole = under >= last
    day.style.setProperty(LEFT, Math.max(0, Math.min(1, under / last)).toFixed(2))
  }
}
