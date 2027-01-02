import { createContext, useContext } from 'react'

// The foot of a drawer (D-545): where its one main action stands, whatever its body scrolls to. NULL outside a drawer.

export const DrawerFootContext = createContext<HTMLElement | null>(null)

export function useDrawerFoot(): HTMLElement | null {
  return useContext(DrawerFootContext)
}
