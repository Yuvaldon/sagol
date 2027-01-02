import { OUTBOX } from '@config'
import { browserStore } from './browserStore'

// What was done on this device with no connection and waits to be sent (D-578): each act a record of its own, so that two
// windows of the app never write over each other. What an act is, and when it goes, is decided by who keeps it (`logic`).

export interface KeptActs {
  readonly read: () => Promise<readonly unknown[]>
  readonly keep: (id: string, act: unknown) => Promise<void>
  readonly drop: (id: string) => Promise<void>
  readonly forget: () => Promise<void>
}

export function keptActsOver(factory: () => IDBFactory): KeptActs {
  const attempt = browserStore(factory, OUTBOX.database, OUTBOX.store)
  return {
    read: async () => (await attempt<unknown[]>('readonly', (store) => store.getAll())) ?? [],
    keep: async (id, act) => {
      await attempt('readwrite', (store) => store.put(act, id))
    },
    drop: async (id) => {
      await attempt('readwrite', (store) => store.delete(id))
    },
    forget: async () => {
      await attempt('readwrite', (store) => store.clear())
    },
  }
}

export function browserKeptActs(): KeptActs {
  return keptActsOver(() => indexedDB)
}
