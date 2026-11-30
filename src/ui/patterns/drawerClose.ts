import { createContext, useContext } from 'react'

// How a drawer's own ✕ closes it (D-500): through the surface around it, which slides it out first (the phone's sheet
// back down, the side panel back to its edge). Outside such a surface the caller's close is used as it is.

export const DrawerCloseContext = createContext<(() => void) | null>(null)

/** The surface's animated close, or `onClose` itself where there is none. */
export function useDrawerClose(onClose: () => void): () => void {
  return useContext(DrawerCloseContext) ?? onClose
}
