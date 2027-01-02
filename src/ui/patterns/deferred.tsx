import { use, useEffect, type ComponentType } from 'react'

// What opens over the screen keeps its code out of the first load (D-210) and still opens at once (D-543): it is fetched
// while the app rests, after the first screen is drawn, and drawn without a loading word once it is here.

const waiting = new Set<() => Promise<unknown>>()

/** A component whose code is fetched on its own: at rest by `useDeferredCode`, or as it first opens, whichever is first. */
export function deferred<Props extends object>(load: () => Promise<ComponentType<Props>>): ComponentType<Props> {
  let arriving: Promise<ComponentType<Props>> | null = null
  /** The one that did not arrive, until whoever opened it was told. */
  let failed: Promise<ComponentType<Props>> | null = null
  const fetchIt = () => {
    if (arriving !== null) return arriving
    const loading = load().then(
      (component) => {
        // Marked as React marks what `use` has already waited for, so it opens with no loading word.
        Object.assign(loading, { status: 'fulfilled', value: component })
        waiting.delete(atRest)
        return component
      },
      (error: unknown) => {
        Object.assign(loading, { status: 'rejected', reason: error })
        failed = loading
        waiting.delete(atRest)
        throw error
      },
    )
    arriving = loading
    return loading
  }
  /** Asked again the next time it opens. */
  const forget = () => {
    if (arriving === failed) arriving = null
    failed = null
  }
  /** Nobody waits for what is fetched at rest, so there is nobody to tell. */
  const atRest = () => fetchIt().finally(forget)
  waiting.add(atRest)
  return function Deferred(props: Props) {
    const loading = fetchIt()
    // Asked again at once, one that does not arrive would be asked for without end: this opening fails, and the next one asks.
    if (loading === failed) setTimeout(forget)
    const Body = use(loading)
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
