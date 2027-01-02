import { createContext, useContext, useLayoutEffect, useRef } from 'react'

// What a drawer lends to what it holds (D-545): its foot, where its one main action stands whatever its body scrolls to, and
// its title, which a form opened inside it takes for as long as it is there. NULL outside a drawer, and around what stands in
// one with an action of its own beside it.

export interface DrawerEnds {
  /** NULL until the drawer is on the page. */
  readonly foot: HTMLElement | null
  /** Shows what is open inside the drawer in the place of its own title; NULL gives the drawer's own back. */
  readonly rename: (inside: DrawerInside | null) => void
}

/** What is open inside a drawer: its title, and the way back to what it was opened from, if there is one. */
export interface DrawerInside {
  readonly title: string
  readonly back: (() => void) | null
}

export const DrawerFootContext = createContext<DrawerEnds | null>(null)

export function useDrawerEnds(): DrawerEnds | null {
  return useContext(DrawerFootContext)
}

/** Names the drawer for as long as what calls it is shown; answers whether there is a drawer to name. */
export function useDrawerTitle(title: string | null, back: (() => void) | null = null): boolean {
  const rename = useDrawerEnds()?.rename ?? null
  const latest = useRef(back)
  useLayoutEffect(() => {
    latest.current = back
  }, [back])
  const leads = back !== null
  useLayoutEffect(() => {
    if (rename === null || title === null) return undefined
    rename({ title, back: leads ? () => latest.current?.() : null })
    return () => {
      rename(null)
    }
  }, [leads, rename, title])
  return rename !== null
}
