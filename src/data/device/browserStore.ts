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

/**
 * Runs one request on the store; NULL in a browser without the database, or one that refuses. A phone may close the database
 * of an app in the background: then it is opened again, once for each request.
 */
export function browserStore(factory: () => IDBFactory, database: string, name: string): Attempt {
  let opening: Promise<IDBDatabase> | null = null
  const open = () =>
    (opening ??= (async () => {
      const request = factory().open(database, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(name)
      }
      const opened = await settled(request)
      opened.onclose = () => {
        opening = null
      }
      return opened
    })())
  return async (mode, work) => {
    const run = async () => settled(work((await open()).transaction(name, mode).objectStore(name)))
    try {
      return await run()
    } catch {
      opening = null
    }
    try {
      return await run()
    } catch {
      opening = null
      return null
    }
  }
}
