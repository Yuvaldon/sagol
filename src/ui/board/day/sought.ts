import { useLayoutEffect, useRef } from 'react'

// The request the board was opened on (D-587), among the rows of a list: it comes to the middle of what the list shows, once,
// as the list opens. What the reader scrolls after that stays theirs.

/** On the row of the request that is looked for. */
export const SOUGHT_ATTRIBUTE = 'data-sought'

/** How far under the top of what scrolls an element stands. */
export function topIn(page: HTMLElement, element: HTMLElement): number {
  return element.getBoundingClientRect().top - page.getBoundingClientRect().top
}

/** Scrolls the page until the element stands `at` pixels under its top. */
export function putAt(page: HTMLElement, element: HTMLElement, at: number): void {
  page.scrollTop += topIn(page, element) - at
}

/** Where an element stands in the middle of `height` pixels, of which `over` at their top and `under` at their foot are covered; never under the top of them. */
export function middleOf(element: number, { height, over, under }: { readonly height: number; readonly over: number; readonly under: number }): number {
  return Math.max(over, over + (height - over - under - element) / 2)
}

/** Whether a list still owes its reader the request: `bring` runs until it answers that it did. */
export function useOnceSought(sought: boolean, bring: () => boolean): void {
  const done = useRef(false)
  const latest = useRef(bring)
  useLayoutEffect(() => {
    latest.current = bring
  })
  useLayoutEffect(() => {
    if (sought && !done.current) done.current = latest.current()
  })
}
