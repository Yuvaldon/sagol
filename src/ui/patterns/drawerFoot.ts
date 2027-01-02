import { createContext, useContext, useLayoutEffect } from 'react'

// What a drawer lends to what it holds (D-545): its foot, where its one main action stands whatever its body scrolls to, and
// its title, which a form opened inside it takes for as long as it is there. NULL outside a drawer, and around what stands in
// one with an action of its own beside it.

export interface DrawerEnds {
  /** NULL until the drawer is on the page. */
  readonly foot: HTMLElement | null
  /** Shows another title in the drawer's own place; NULL gives the drawer's own back. */
  readonly rename: (title: string | null) => void
}

export const DrawerFootContext = createContext<DrawerEnds | null>(null)

export function useDrawerEnds(): DrawerEnds | null {
  return useContext(DrawerFootContext)
}

/** Names the drawer for as long as what calls it is shown; answers whether there is a drawer to name. */
export function useDrawerTitle(title: string | null): boolean {
  const rename = useDrawerEnds()?.rename ?? null
  useLayoutEffect(() => {
    if (rename === null || title === null) return undefined
    rename(title)
    return () => {
      rename(null)
    }
  }, [rename, title])
  return rename !== null
}
