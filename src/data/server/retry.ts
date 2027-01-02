import { REMOTE } from '@config'

// Two transactions that write at the same moment (D-201): the database lets one through, and the other is run again.

/** Thrown inside a transaction whose store lost a race, so that nothing of it is kept and the whole of it runs again. */
export class RetryRequest extends Error {}

/** Half of the wait is a part of chance, so two requests that lost to each other do not meet again. */
const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms / 2 + (ms / 2) * Math.random())
  })

/**
 * Runs `work` again while it loses serialization races; NULL when it cannot be answered. Who won may still be writing, and
 * the same race is lost to it until it is done, so each try waits longer than the one before it.
 */
export async function retrying<T>(work: () => Promise<T>): Promise<T | null> {
  for (const wait of [0, ...REMOTE.lostRaceWaitsMs]) {
    if (wait > 0) await pause(wait)
    try {
      return await work()
    } catch (error) {
      if (!(error instanceof RetryRequest) && !isSerializationFailure(error)) return null
    }
  }
  return null
}

function isSerializationFailure(error: unknown): boolean {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : ''
  return code === '40001' || code === '40P01'
}
