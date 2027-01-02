import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { watchConnection } from './connection'

// Test data only (iron rule 4).

const ANSWER = new Response('{}')
const NOW = '2026-11-08T10:00:00.000Z'

function setUp(answers: { call?: () => Promise<Response>; ask?: () => Promise<Response>; online?: boolean } = {}) {
  let online = answers.online ?? true
  let tell: () => void = () => undefined
  const ask = vi.fn(answers.ask ?? (() => Promise.resolve(ANSWER)))
  const connection = watchConnection({
    fetch: answers.call ?? (() => Promise.resolve(ANSWER)),
    time: { now: () => NOW },
    ask,
    askAgainMs: 1_000,
    atMostMs: 4_000,
    browser: { online: () => online, onChange: (listener) => (tell = listener) },
  })
  const changes: boolean[] = []
  connection.subscribe(() => changes.push(connection.current()))
  return {
    connection,
    ask,
    changes,
    browserSays: (word: boolean) => {
      online = word
      tell()
    },
  }
}

const refused = (): Promise<Response> => Promise.reject(new TypeError('failed to fetch'))

describe('whether the server is reached (D-578)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('an answer is a connection, and the time of the data is kept; of anything else, only that the server is there', async () => {
    const { connection } = setUp()
    await connection.fetchAside('/')
    expect(connection.heardAt()).toBeNull()
    await connection.fetch('/')
    expect(connection.current()).toBe(true)
    expect(connection.heardAt()).toBe(NOW)
  })

  it('a server that could not serve is none, and is told apart from a phone with no network', async () => {
    const { connection } = setUp({ call: () => Promise.resolve(new Response(null, { status: 503 })), ask: () => Promise.resolve(new Response(null, { status: 503 })) })
    await connection.fetch('/')
    expect([connection.current(), connection.serverDown(), connection.heardAt()]).toEqual([false, true, null])
    await vi.advanceTimersByTimeAsync(1_000)
    expect(connection.current()).toBe(false)
  })

  it('asks less and less often, and never gives up', async () => {
    const ask = vi.fn(refused)
    const { connection } = setUp({ call: refused, ask })
    await expect(connection.fetch('/')).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(7_000)
    expect(ask).toHaveBeenCalledTimes(3)
    await vi.advanceTimersByTimeAsync(8_000)
    expect(ask).toHaveBeenCalledTimes(5)
  })

  it('a call its caller gave up says nothing, and one that waited its whole time does', async () => {
    const { connection } = setUp({ call: refused })
    await expect(connection.fetch('/', { signal: AbortSignal.abort() })).rejects.toThrow()
    expect(connection.current()).toBe(true)
    await expect(connection.fetch('/', { signal: AbortSignal.abort(new DOMException('', 'TimeoutError')) })).rejects.toThrow()
    expect(connection.current()).toBe(false)
  })

  it('a call that never came back is none, though the browser says there is one, and the app asks until one does', async () => {
    const ask = vi.fn(refused)
    const { connection, changes } = setUp({ call: refused, ask })
    await expect(connection.fetch('/')).rejects.toThrow()
    expect(connection.current()).toBe(false)
    await vi.advanceTimersByTimeAsync(3_500)
    expect(ask).toHaveBeenCalledTimes(2)
    ask.mockResolvedValue(ANSWER)
    await vi.advanceTimersByTimeAsync(4_000)
    expect(connection.current()).toBe(true)
    expect(changes).toEqual([false, true])
    await vi.advanceTimersByTimeAsync(10_000)
    expect(ask).toHaveBeenCalledTimes(3)
  })

  it('believes the browser that there is none at once, and asks as soon as it says there is', async () => {
    const { connection, ask, browserSays } = setUp()
    browserSays(false)
    expect(connection.current()).toBe(false)
    await vi.advanceTimersByTimeAsync(5_000)
    expect(ask).not.toHaveBeenCalled()
    browserSays(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(connection.current()).toBe(true)
  })

  it('opens with none where the browser says so', () => {
    expect(setUp({ online: false }).connection.current()).toBe(false)
  })
})
