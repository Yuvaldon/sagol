import { DEFERRED } from '@config'
import { use, useEffect, type ComponentType } from 'react'

// What opens over the screen keeps its code out of the first load (D-210) and still opens at once (D-543): it is fetched
// while the app rests, after the first screen is drawn, and drawn without a loading word once it is here.

const waiting = new Set<() => Promise<unknown>>()

/** A component whose code is fetched on its own: at rest by `useDeferredCode`, or as it first opens, whichever is first. */
export function deferred<Props extends object>(load: () => Promise<ComponentType<Props>>): ComponentType<Props> {
  let arriving: Promise<ComponentType<Props>> | null = null
  const fetchIt = () => {
    if (arriving !== null) return arriving
    const loading = load().then(
      (component) => {
        // Marked as React marks what `use` has already waited for, so it opens with no loading word.
        Object.assign(loading, { status: 'fulfilled', value: component })
        waiting.delete(fetchIt)
        return component
      },
      (error: unknown) => {
        // Whoever opened it is told first, and only then may it be asked for again: asked at once, one that does not arrive
        // would be asked for without end.
        setTimeout(() => {
          arriving = null
        }, DEFERRED.againMs)
        waiting.delete(fetchIt)
        throw error
      },
    )
    arriving = loading
    return loading
  }
  waiting.add(fetchIt)
  return function Deferred(props: Props) {
    const Body = use(fetchIt())
    return <Body {...props} />
  }
}

/** Fetches what waits, one after the other, each while the browser has nothing better to do. */
export function useDeferredCode(): void {
  useEffect(() => {
    let stopped = false
    const atRest = (work: () => void) => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback(work)
      else setTimeout(work)
    }
    const next = () => {
      const [first] = waiting
      if (stopped || first === undefined) return
      void first()
        .catch(() => undefined)
        .finally(() => {
          atRest(next)
        })
    }
    atRest(next)
    return () => {
      stopped = true
    }
  }, [])
}
