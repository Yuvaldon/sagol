import { REMOTE } from '@config'
import { AuthUserId, type AuthIdentity } from '@contracts'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createCommandGateway, type GatewayDependencies } from './gateway'

// A request that loses a race is run again only after a while (D-201): who won is still writing. Sample data, test file only.

const actor: AuthIdentity = { auth_user_id: AuthUserId.parse(crypto.randomUUID()), provider: 'google', email: 'owner@example.test', email_verified: true, display_name: null }
const REQUEST = { kind: 'session', group: 'session', method: 'current', args: [] }
const ANSWER = { result: { ok: true, value: null }, changes: [] }
const WAITS = REMOTE.lostRaceWaitsMs

/** A gateway over a database that refuses the first `losses` tries with `code`; the times it was asked are kept. */
function gateway(losses: number, code: string) {
  const asked: number[] = []
  const transact = () => {
    asked.push(performance.now())
    return asked.length > losses ? Promise.resolve(ANSWER) : Promise.reject(Object.assign(new Error('refused'), { code }))
  }
  const handle = createCommandGateway({ transact: transact as never, catalog: { columns: new Map() } as GatewayDependencies['catalog'], time: { now: () => '2026-11-08T10:00:00.000Z' }, bootstrapOwnerEmail: 'owner@example.test' })
  return { asked, answer: handle(actor, REQUEST) }
}

describe('a request that loses a race', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('is run again after longer and longer waits, until it goes through', async () => {
    const { asked, answer } = gateway(WAITS.length, '40001')
    await vi.runAllTimersAsync()
    expect(await answer).toEqual(ANSWER)
    const waited = asked.slice(1).map((at, index) => at - (asked[index] ?? 0))
    expect(waited).toHaveLength(WAITS.length)
    waited.forEach((ms, index) => {
      const most = WAITS[index] ?? 0
      expect(ms).toBeGreaterThanOrEqual(most / 2)
      expect(ms).toBeLessThanOrEqual(most)
    })
  })

  it('answers that it is not available once the last wait is over', async () => {
    const { asked, answer } = gateway(Number.POSITIVE_INFINITY, '40P01')
    await vi.runAllTimersAsync()
    expect((await answer).result).toEqual({ ok: false, error: { code: 'unavailable' } })
    expect(asked).toHaveLength(WAITS.length + 1)
  })

  it('is asked once when the database refused it for another reason', async () => {
    const { asked, answer } = gateway(1, '08006')
    await vi.runAllTimersAsync()
    expect((await answer).result).toEqual({ ok: false, error: { code: 'unavailable' } })
    expect(asked).toHaveLength(1)
  })
})
