import { STORAGE_KEYS } from '@config'
import { SoldierId } from '@contracts'
import { describe, expect, it, vi } from 'vitest'
import { viewAsOver } from './viewAs'

// Test data only (iron rule 4).

const soldier = SoldierId.parse('22222222-2222-4222-8222-222222222222')

function storageOf(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
    removeItem: (key: string) => {
      values.delete(key)
    },
  } as unknown as Storage
  return { values, storage: () => storage }
}

describe('whom an administrator looks as (D-507)', () => {
  it('is kept over a reload, told to who listens, and gone when they return', () => {
    const { values, storage } = storageOf()
    const viewAs = viewAsOver(storage)
    const heard = vi.fn()
    viewAs.subscribe(heard)
    expect(viewAs.current()).toBeNull()
    viewAs.choose(soldier)
    viewAs.choose(soldier)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(viewAsOver(storage).current()).toBe(soldier)
    viewAs.choose(null)
    expect(heard).toHaveBeenCalledTimes(2)
    expect(values.size).toBe(0)
  })

  it('reads anything but a soldier as nobody, and works without storage', () => {
    expect(viewAsOver(storageOf({ [STORAGE_KEYS.viewAs]: 'someone' }).storage).current()).toBeNull()
    const blocked = viewAsOver(() => {
      throw new Error('blocked')
    })
    blocked.choose(soldier)
    expect(blocked.current()).toBe(soldier)
  })
})
