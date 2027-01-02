import type { TimeSource, Timestamp, Unsubscribe } from '@contracts'

// Whether this device reaches the server (D-578). The browser's own word is not enough: a phone can hold a signal that
// carries nothing. So the calls themselves tell: one that came back says there is a connection, one that never did says
// there is none, and until one comes back the app asks again on its own.

export interface Connection {
  readonly current: () => boolean
  /** When the server last answered this window; NULL until it did. */
  readonly heardAt: () => Timestamp | null
  /** Called when the connection is lost and when it is back. */
  readonly subscribe: (listener: () => void) => Unsubscribe
  /** `fetch`, listened to. */
  readonly fetch: typeof fetch
  /** A call could not even leave: nothing vouched for who makes it. */
  readonly lost: () => void
}

export interface ConnectionDependencies {
  readonly fetch: typeof fetch
  readonly time: TimeSource
  /** Any answer to it says there is a connection. */
  readonly ask: (fetch: typeof globalThis.fetch) => Promise<Response>
  readonly askAgainMs: number
  /** The browser's own word, and when it changes. */
  readonly browser: { readonly online: () => boolean; readonly onChange: (listener: () => void) => void }
}

/** A call its own caller gave up says nothing of the connection; one that waited its whole time does. */
function givenUp(signal: AbortSignal | null | undefined): boolean {
  return signal?.aborted === true && (signal.reason as { readonly name?: unknown } | null)?.name !== 'TimeoutError'
}

export function watchConnection({ fetch, time, ask, askAgainMs, browser }: ConnectionDependencies): Connection {
  const listeners = new Set<() => void>()
  let connected = browser.online()
  let heardAt: Timestamp | null = null
  let timer: ReturnType<typeof setTimeout> | null = null

  function change(next: boolean): void {
    if (connected === next) return
    connected = next
    for (const listener of [...listeners]) listener()
  }
  function heard(): void {
    heardAt = time.now()
    if (timer !== null) clearTimeout(timer)
    timer = null
    change(true)
  }
  function askNow(): void {
    if (timer !== null) clearTimeout(timer)
    timer = null
    // With the browser sure that there is none, it tells when there is one again.
    if (connected || !browser.online()) return
    ask(fetch).then(heard, askLater)
  }
  function askLater(): void {
    timer ??= setTimeout(askNow, askAgainMs)
  }
  function lost(): void {
    change(false)
    askLater()
  }
  browser.onChange(() => {
    if (browser.online()) askNow()
    else change(false)
  })

  return {
    current: () => connected,
    heardAt: () => heardAt,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async fetch(input, init) {
      try {
        const response = await fetch(input, init)
        heard()
        return response
      } catch (error) {
        if (!givenUp(init?.signal)) lost()
        throw error
      }
    },
    lost,
  }
}

/** The browser's word, and the moments to listen to it: a change of the network, and the app back in sight. */
export function browserOnline(): ConnectionDependencies['browser'] {
  return {
    online: () => navigator.onLine,
    onChange(listener) {
      addEventListener('online', listener)
      addEventListener('offline', listener)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') listener()
      })
    },
  }
}
