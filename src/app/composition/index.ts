import { HIDDEN_FEATURES, REMOTE, type Env } from '@config'
import { askPushKey, browserDeviceStores, browserKeptActs, browserKeptRecord, browserOnline, browserViewAs, loadLocalData, loadRemoteData, watchConnection } from '@data'
import { t } from '@i18n'
import type { LogicPorts, ShellPort } from '@logic'
import { createBrowserPush } from '../shell/push'
import { systemTime } from '../time'

/**
 * Builds the pair the env names (D-207), loading only that pair's chunk (D-210). Google's client
 * finishes a returning redirect before this answers, so the router never sees the OAuth code. It
 * rejects only when a chunk cannot load. The shell (D-183) is built before the env is read, so it is passed in;
 * the push port (D-356) needs the key of the server the env names, so it is built here.
 */
export async function composePorts(env: Env, origin: string, shell: ShellPort): Promise<LogicPorts> {
  const hidden = HIDDEN_FEATURES[env.productScope]
  // Looking at the app as another soldier (D-507): on a deploy marked staging. The server decides again, by its own setting.
  const viewing = env.testingTools ? { viewAs: browserViewAs() } : {}
  const testing = { ...viewing, ...(env.version === null ? {} : { version: env.version }) }
  if (env.authMode === 'local') {
    const { browserIdentityStore, createLocalAuthProvider, createLocalDataAdapter } = await loadLocalData()
    const auth = createLocalAuthProvider(browserIdentityStore())
    const data = createLocalDataAdapter({
      identity: auth,
      time: systemTime,
      // The names a store from before gives the built-in leave group (D-347): user data, proposed as the claim proposes them.
      rotationLeave: { group: t('onboarding.rotationGroupName'), type: t('onboarding.rotationTypeName') },
      sheet: { sheet_id: 'trial' },
      ...viewing,
    })
    // The local adapter stores the device and sends nothing (spec parity); with no key there is no switch (D-076).
    return { auth, data, time: systemTime, shell, push: createBrowserPush(() => Promise.resolve(env.pushPublicKey)), device: browserDeviceStores(), hidden, ...testing }
  }
  const { url, anonKey } = env.remote
  // Every call to the server tells whether it is reached (D-578).
  const connection = watchConnection({
    fetch: (input, init) => fetch(input, init),
    time: systemTime,
    // The function that serves the data, asked for what it tells anyone (D-574).
    ask: (call) => call(new URL(REMOTE.commandsPath, url), { headers: { apikey: anonKey }, signal: AbortSignal.timeout(REMOTE.requestTimeoutMs) }),
    askAgainMs: REMOTE.askAgainMs,
    atMostMs: REMOTE.askAtMostMs,
    browser: browserOnline(),
  })
  // What the phone kept of the last time, and what waits on it to be sent, are read beside the code that replaces them (D-543, D-579).
  const record = browserKeptRecord()
  const acts = browserKeptActs()
  const [{ createRemoteDataAdapter, loadGoogleAuth }, kept, waiting] = await Promise.all([loadRemoteData(), record.read(), acts.read()])
  const lastKnown = env.version === null ? {} : { lastKnown: { kept, build: env.version, keep: record.keep, forget: record.forget } }
  const outbox = { kept: waiting ?? [], read: acts.read, keep: acts.keep, drop: acts.drop, forget: acts.forget }
  const google = await loadGoogleAuth({ url, apiKey: anonKey, fetch: connection.fetchAside }, { redirectTo: origin })
  const data = createRemoteDataAdapter({
    url,
    apiKey: anonKey,
    identity: google.provider,
    accessToken: () =>
      google.accessToken().catch((error: unknown) => {
        // Nobody vouched for who calls, so no call left: to the screens that is no connection (D-578).
        connection.lost()
        throw error
      }),
    fetch: connection.fetch,
    ...viewing,
  })
  const askKey = () => (env.pushPublicKey === null ? askPushKey({ url, apiKey: anonKey, fetch: connection.fetchAside }) : Promise.resolve(env.pushPublicKey))
  return { auth: google.provider, data, time: systemTime, shell, push: createBrowserPush(askKey), device: browserDeviceStores(), hidden, connection, outbox, ...lastKnown, ...testing }
}
