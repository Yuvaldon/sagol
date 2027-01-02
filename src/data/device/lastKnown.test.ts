import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { keptRecordOver } from './lastKnown'

// Test data only (iron rule 4).

describe('what a device keeps of the last time (D-543)', () => {
  it('keeps one record over a reload, the newest, until it is forgotten', async () => {
    const first = keptRecordOver(() => indexedDB)
    expect(await first.read()).toBeNull()
    await first.keep({ at: 1 })
    await first.keep({ at: 2 })
    expect(await keptRecordOver(() => indexedDB).read()).toEqual({ at: 2 })
    await first.forget()
    expect(await first.read()).toBeNull()
  })

  it('keeps nothing, and fails nothing, where the browser refuses', async () => {
    const refused = keptRecordOver(() => {
      throw new Error('blocked')
    })
    await refused.keep({ at: 1 })
    await refused.forget()
    expect(await refused.read()).toBeNull()
  })
})
