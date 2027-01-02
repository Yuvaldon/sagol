import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { keptActsOver } from './outbox'

// Test data only (iron rule 4).

describe('what waits on a device to be sent (D-578)', () => {
  it('keeps each act by itself over a reload, until it is dropped or all are forgotten', async () => {
    const acts = keptActsOver(() => indexedDB)
    expect(await acts.read()).toEqual([])
    await acts.keep('a', { act: 1 })
    await acts.keep('b', { act: 2 })
    await acts.keep('a', { act: 3 })
    expect(await keptActsOver(() => indexedDB).read()).toEqual([{ act: 3 }, { act: 2 }])
    await acts.drop('a')
    expect(await acts.read()).toEqual([{ act: 2 }])
    await acts.forget()
    expect(await acts.read()).toEqual([])
  })

  it('keeps nothing, and fails nothing, where the browser refuses', async () => {
    const refused = keptActsOver(() => {
      throw new Error('blocked')
    })
    await refused.keep('a', {})
    await refused.drop('a')
    expect(await refused.read()).toEqual([])
  })
})
