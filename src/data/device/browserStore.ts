/** One object store of an IndexedDB database of its own, kept on this device alone. */
export type Attempt = <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) => Promise<T | null>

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

/** Runs one request on the store; NULL in a browser without the database, or one that refuses. */
export function browserStore(factory: () => IDBFactory, database: string, name: string): Attempt {
  let opening: Promise<IDBDatabase> | null = null
  const open = () =>
    (opening ??= (async () => {
      const request = factory().open(database, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(name)
      }
      return settled(request)
    })())
  return async (mode, work) => {
    try {
      const opened = await open()
      return await settled(work(opened.transaction(name, mode).objectStore(name)))
    } catch {
      return null
    }
  }
}
