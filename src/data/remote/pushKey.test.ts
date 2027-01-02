import { describe, expect, it, vi } from 'vitest'
import { askPushKey } from './pushKey'

const KEY = 'B'.padEnd(87, 'A')
const asked = (answer: () => Promise<Response>) => {
  const fetch = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<Response>>(answer)
  return { fetch, key: askPushKey({ url: 'https://backend.example', apiKey: 'anon', fetch }) }
}

describe('askPushKey (D-574)', () => {
  it('answers the key of the server that signs the pushes', async () => {
    const { fetch, key } = asked(() => Promise.resolve(Response.json({ push_public_key: KEY })))
    expect(await key).toBe(KEY)
    expect(String(fetch.mock.calls[0]?.[0])).toMatch(/^https:\/\/backend\.example\/functions\/v1\/commands/)
  })

  it('answers none where none is sent, and where the server cannot say', async () => {
    expect(await asked(() => Promise.resolve(Response.json({ push_public_key: null }))).key).toBeNull()
    expect(await asked(() => Promise.resolve(Response.json({ push_public_key: 'short' }))).key).toBeNull()
    expect(await asked(() => Promise.resolve(new Response(null, { status: 405 }))).key).toBeNull()
    expect(await asked(() => Promise.reject(new Error('offline'))).key).toBeNull()
  })
})
