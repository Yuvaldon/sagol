import { LAST_KNOWN } from '@config'
import { browserStore } from './browserStore'

// What this device keeps of the last time the app was open (D-543): one record in an IndexedDB database of its own. It
// decides nothing about what is kept or whose it is; who asked for it does (`logic`). A browser without the database, or
// one that refuses, keeps nothing: the app then opens as it does the first time.

export interface KeptRecord {
  /** The record as it was when the app opened; NULL when there was none. */
  readonly read: () => Promise<unknown>
  readonly keep: (record: unknown) => Promise<void>
  readonly forget: () => Promise<void>
}

export function keptRecordOver(factory: () => IDBFactory): KeptRecord {
  const attempt = browserStore(factory, LAST_KNOWN.database, LAST_KNOWN.store)
  return {
    read: async () => (await attempt<unknown>('readonly', (store) => store.get(LAST_KNOWN.store))) ?? null,
    keep: async (record) => {
      await attempt('readwrite', (store) => store.put(record, LAST_KNOWN.store))
    },
    forget: async () => {
      await attempt('readwrite', (store) => store.clear())
    },
  }
}

export function browserKeptRecord(): KeptRecord {
  return keptRecordOver(() => indexedDB)
}
