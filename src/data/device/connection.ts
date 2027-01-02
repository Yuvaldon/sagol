import type { TimeSource, Timestamp, Unsubscribe } from '@contracts'

// Whether this device reaches the server (D-578). The browser's own word is not enough: a phone can hold a signal that
// carries nothing. So the calls themselves tell: one the server answered says there is a connection, one that never came back,
// or that the server could not serve, says there is none, and until one is served the app asks again on its own.

export interface Connection {
  readonly current: () => boolean
  /** When the server last answered this window with data; NULL until it did. */
  readonly heardAt: () => Timestamp | null
  /** While it is not reached: whether the server itself is what does not work. */
  readonly serverDown: () => boolean
  /** Called when the connection is lost and when it is back. */
  readonly subscribe: (listener: () => void) => Unsubscribe
  /** `fetch` for the app's data, listened to. */
  readonly fetch: typeof fetch
  /** `fetch` for anything else of the server: it tells whether the server is reached, and nothing of how old the data is. */
  readonly fetchAside: typeof fetch
  /** A call could not even leave: nothing vouched for who makes it. */
  readonly lost: () => void
}

export interface ConnectionDependencies {
  readonly fetch: typeof fetch
  readonly time: TimeSource
  /** Asks the one that serves the data, for nothing. */
  readonly ask: (fetch: typeof globalThis.fetch) => Promise<Response>
  /** How long until it is asked again: twice as long each time, up to `atMostMs`. */
  readonly askAgainMs: number
  readonly atMostMs: number
  /** The browser's own word, and when it changes. */
  readonly browser: { readonly online: () => boolean; readonly onChange: (listener: () => void) => void }
}

/** A call its own caller gave up says nothing of the connection; one that waited its whole time does. */
function givenUp(signal: AbortSignal | null | undefined): boolean {
  return signal?.aborted === true && (signal.reason as { readonly name?: unknown } | null)?.name !== 'TimeoutError'
}

const isServed = ({ status }: Response): boolean => status < 500

export function watchConnection({ fetch, time, ask, askAgainMs, atMostMs, browser }: ConnectionDependencies): Connection {
  const listeners = new Set<() => void>()
  let connected = browser.online()
  let heardAt: Timestamp | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let wait = askAgainMs
  let down = false

  function change(next: boolean): void {
    if (connected === next) return
    connected = next
    for (const listener of [...listeners]) listener()
  }
  function stopAsking(): void {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }
  function reached(): void {
    stopAsking()
    change(true)
  }
  function askNow(): void {
    stopAsking()
    // With the browser sure that there is none, it tells when there is one again.
    if (connected || !browser.online()) return
    ask(fetch).then((response) => {
      if (isServed(response)) reached()
      else askLater()
    }, askLater)
  }
  function askLater(): void {
    if (timer !== null) return
    timer = setTimeout(askNow, wait)
    wait = Math.min(wait * 2, atMostMs)
  }
  function lost(isDown = false): void {
    down = isDown
    change(false)
    askLater()
  }
  browser.onChange(() => {
    if (!browser.online()) {
      down = false
      change(false)
      return
    }
    wait = askAgainMs
    askNow()
  })

  const listened =
    (isData: boolean): typeof globalThis.fetch =>
    async (input, init) => {
      let response: Response
      try {
        response = await fetch(input, init)
      } catch (error) {
        if (!givenUp(init?.signal)) lost()
        throw error
      }
      if (!isServed(response)) {
        lost(true)
        return response
      }
      if (isData && response.ok) {
        heardAt = time.now()
        // Only the data itself says that it is served: a reachable server with no data may be lost again at once.
        wait = askAgainMs
      }
      reached()
      return response
    }

  return {
    current: () => connected,
    heardAt: () => heardAt,
    serverDown: () => down,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    fetch: listened(true),
    fetchAside: listened(false),
    lost: () => {
      lost()
    },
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
