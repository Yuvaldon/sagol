import { STORAGE_KEYS } from '@config'

/**
 * The user of the session the Google auth client keeps on this device (D-543), as it stored it, or NULL. It only tells
 * the app whom it opens for: a request is answered by the token alone, which the server reads (D-201).
 */
export function keptUserOver(storage: () => Storage): () => unknown {
  return () => {
    try {
      const kept: unknown = JSON.parse(storage().getItem(STORAGE_KEYS.googleSession) ?? 'null')
      return typeof kept === 'object' && kept !== null && 'user' in kept ? kept.user : null
    } catch {
      return null
    }
  }
}

export const browserKeptUser = keptUserOver(() => localStorage)
