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

const FADE_PX = 44
const UNDER = '--under'

/** How much has gone under the heading that waits `line` pixels from the list's top: its soft edge is that strong. */
export function fadeUnder(list: HTMLElement, line: number): void {
  const top = list.getBoundingClientRect().top + line
  for (const group of list.querySelectorAll<HTMLElement>(DOM.dayGroup)) {
    const box = group.getBoundingClientRect()
    if (box.bottom < top) continue
    group.style.setProperty(UNDER, Math.max(0, Math.min(1, (top - box.top) / FADE_PX)).toFixed(2))
    if (box.top > top) return
  }
}

/** The last of a day's rows, in pixels, over which its own words above them go too. */
const LAST_PX = 40
const LEFT = '--left'

/**
 * How much of each day is left under its words, which wait at the list's top: they go with the end of its last row, so a day
 * never stands there with nothing under it, as if it were empty (D-528).
 */
export function fadeDay(list: HTMLElement, days: readonly HTMLElement[], headPx: number): void {
  const top = list.getBoundingClientRect().top + headPx
  let whole = false
  for (const day of days) {
    if (whole) {
      day.style.removeProperty(LEFT)
      continue
    }
    const under = day.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(day).paddingBottom) - top
    whole = under >= LAST_PX
    day.style.setProperty(LEFT, Math.max(0, Math.min(1, under / LAST_PX)).toFixed(2))
  }
}
