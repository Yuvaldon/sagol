import { use, useEffect, type ComponentType } from 'react'

// What opens over the screen keeps its code out of the first load (D-210) and still opens at once (D-543): it is fetched
// while the app rests, after the first screen is drawn, and drawn without a loading word once it is here.

const waiting = new Set<() => Promise<unknown>>()

/** A component whose code is fetched on its own: at rest by `useDeferredCode`, or as it first opens, whichever is first. */
export function deferred<Props extends object>(load: () => Promise<ComponentType<Props>>): ComponentType<Props> {
  let Loaded: ComponentType<Props> | null = null
  let arriving: Promise<ComponentType<Props>> | null = null
  const fetchIt = () => {
    arriving ??= load().then(
      (component) => {
        Loaded = component
        waiting.delete(fetchIt)
        return component
      },
      (error: unknown) => {
        // One that did not arrive is asked again the next time it opens.
        arriving = null
        waiting.delete(fetchIt)
        throw error
      },
    )
    return arriving
  }
  waiting.add(fetchIt)
  return function Deferred(props: Props) {
    const Body = Loaded ?? use(fetchIt())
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
