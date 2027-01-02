import { HIDDEN_FEATURES, type Env } from '@config'
import { askPushKey, browserDeviceStores, browserKeptRecord, browserViewAs, loadLocalData, loadRemoteData } from '@data'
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
      ...viewing,
    })
    // The local adapter stores the device and sends nothing (spec parity); with no key there is no switch (D-076).
    return { auth, data, time: systemTime, shell, push: createBrowserPush(() => Promise.resolve(env.pushPublicKey)), device: browserDeviceStores(), hidden, ...testing }
  }
  const { url, anonKey } = env.remote
  // What the phone kept of the last time is read beside the code that replaces it (D-543).
  const record = browserKeptRecord()
  const [{ createRemoteDataAdapter, loadGoogleAuth }, kept] = await Promise.all([loadRemoteData(), record.read()])
  const lastKnown = env.version === null ? {} : { lastKnown: { kept, build: env.version, keep: record.keep, forget: record.forget } }
  const google = await loadGoogleAuth({ url, apiKey: anonKey }, { redirectTo: origin })
  const data = createRemoteDataAdapter({
    url,
    apiKey: anonKey,
    identity: google.provider,
    accessToken: google.accessToken,
    fetch: (input, init) => fetch(input, init),
    ...viewing,
  })
  const askKey = () => (env.pushPublicKey === null ? askPushKey({ url, apiKey: anonKey, fetch: (input, init) => fetch(input, init) }) : Promise.resolve(env.pushPublicKey))
  return { auth: google.provider, data, time: systemTime, shell, push: createBrowserPush(askKey), device: browserDeviceStores(), hidden, ...lastKnown, ...testing }
}
