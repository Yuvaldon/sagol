import { REMOTE } from '@config'
import { PushKeyAnswer } from '@contracts'

export interface PushKeySource {
  readonly url: string
  readonly apiKey: string
  readonly fetch: typeof fetch
}

/**
 * The key a browser subscribes to pushes with, asked of the server that signs them (D-574): one setting holds the pair, so
 * the app and the server can never hold different halves. NULL where no push is sent, or the server cannot be asked now.
 */
export async function askPushKey({ url, apiKey, fetch }: PushKeySource): Promise<string | null> {
  const endpoint = new URL(REMOTE.commandsPath, url)
  endpoint.searchParams.set(REMOTE.functionRegionParameter, REMOTE.functionRegion)
  try {
    const response = await fetch(endpoint, { headers: { apikey: apiKey }, signal: AbortSignal.timeout(REMOTE.requestTimeoutMs) })
    if (!response.ok) return null
    const answer = PushKeyAnswer.safeParse(await response.json())
    return answer.success ? answer.data.push_public_key : null
  } catch {
    return null
  }
}
