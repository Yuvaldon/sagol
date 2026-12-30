import { STORAGE_KEYS } from '@config'
import { SoldierId, type ViewAsSource } from '@contracts'

// Whom an administrator looks at the app as (D-507), for this tab alone: it survives a reload and ends with the tab, so
// a closed app always opens as the administrator themself. It only says who is asked for; the data layer decides.

export interface ViewAsChoice extends ViewAsSource {
  /** A soldier to look as; NULL returns to oneself. */
  readonly choose: (soldierId: SoldierId | null) => void
}

export function viewAsOver(storage: () => Storage): ViewAsChoice {
  const key = STORAGE_KEYS.viewAs
  const listeners = new Set<() => void>()
  let current: SoldierId | null = null
  try {
    const stored = SoldierId.safeParse(storage().getItem(key))
    current = stored.success ? stored.data : null
  } catch {
    // No storage: the choice lasts until a reload.
  }
  return {
    current: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    choose(soldierId) {
      if (soldierId === current) return
      current = soldierId
      try {
        if (soldierId === null) storage().removeItem(key)
        else storage().setItem(key, soldierId)
      } catch {
        // Not remembered over a reload, nothing more.
      }
      for (const listener of [...listeners]) listener()
    },
  }
}

export function browserViewAs(): ViewAsChoice {
  return viewAsOver(() => sessionStorage)
}
