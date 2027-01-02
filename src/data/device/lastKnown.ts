import { LAST_KNOWN } from '@config'

// What this device keeps of the last time the app was open (D-543): one record in an IndexedDB database of its own. It
// decides nothing about what is kept or whose it is; who asked for it does (`logic`). A browser without the database, or
// one that refuses, keeps nothing: the app then opens as it does the first time.

export interface KeptRecord {
  /** The record as it was when the app opened; NULL when there was none. */
  readonly read: () => Promise<unknown>
  readonly keep: (record: unknown) => Promise<void>
  readonly forget: () => Promise<void>
}

function settled<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result)
    }
    request.onerror = () => {
      reject(request.error ?? new Error('indexeddb'))
    }
  })
}

export function keptRecordOver(factory: () => IDBFactory): KeptRecord {
  let opening: Promise<IDBDatabase> | null = null
  const open = () =>
    (opening ??= (async () => {
      const request = factory().open(LAST_KNOWN.database, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(LAST_KNOWN.store)
      }
      return settled(request)
    })())
  const attempt = async <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | null> => {
    try {
      const database = await open()
      return await settled(work(database.transaction(LAST_KNOWN.store, mode).objectStore(LAST_KNOWN.store)))
    } catch {
      return null
    }
  }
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
