import { DOM, STARTUP_ERROR_CODES } from '@config'
import { LogicProvider, opensWithoutNetwork, type LogicPorts } from '@logic'
import { FailureScreen, LoadingScreen, OfflineScreen, StartupFailureScreen, UiRoot, UpdateToast } from '@ui'
import { StrictMode, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { composePorts } from './composition'
import { readEnv, readStaging } from './env'
import { AppRouter } from './router'
import { createBrowserShell } from './shell'

function render(root: Root, content: ReactNode): void {
  root.render(
    <StrictMode>
      <UiRoot staging={readStaging()}>{content}</UiRoot>
    </StrictMode>,
  )
}

/**
 * The shell starts first, so the browser's install offer and a waiting version are heard from the first moment
 * (D-183, D-184). The env is parsed next, and the app does not start on an invalid one (D-074). The ports are
 * built before the router mounts, so a returning sign-in has settled first (D-207). Without a network the app opens on
 * what the phone knows (D-578); a phone that knows nothing waits on the offline screen, and starts by itself when the
 * network returns (D-185).
 */
export function mountApp(): void {
  const shell = createBrowserShell({ registerWorker: import.meta.env.PROD })
  const container = document.getElementById(DOM.rootElementId)
  if (!container) throw new Error(STARTUP_ERROR_CODES.rootElementMissing)
  const root = createRoot(container)
  // Before the workspace opens there is no form to lose, so a waiting version takes over at once: a broken deploy
  // never traps an installed app on its failure screen (D-183).
  let workspaceOpen = false
  const takeWaitingUpdate = (): void => {
    if (!workspaceOpen && shell.current().updateReady) shell.applyUpdate()
  }
  shell.subscribe(takeWaitingUpdate)
  const env = readEnv()
  if (!env.ok) {
    render(root, <StartupFailureScreen issues={env.issues} />)
    return
  }
  const needsNetwork = env.value.authMode !== 'local'
  let composing = false
  let composed: LogicPorts | null = null
  const open = (ports: LogicPorts): void => {
    if (workspaceOpen) return
    composed = ports
    if (needsNetwork && !navigator.onLine && !opensWithoutNetwork(ports)) {
      render(root, <OfflineScreen onRetry={start} />)
      return
    }
    workspaceOpen = true
    render(
      root,
      <LogicProvider ports={ports}>
        <AppRouter />
        <UpdateToast />
      </LogicProvider>,
    )
  }
  const start = (): void => {
    if (composed !== null) {
      open(composed)
      return
    }
    if (composing) return
    composing = true
    render(root, <LoadingScreen />)
    composePorts(env.value, location.origin, shell).then(
      open,
      () => {
        composing = false
        takeWaitingUpdate()
        render(root, navigator.onLine ? <FailureScreen error={{ code: 'unavailable' }} /> : <OfflineScreen onRetry={start} />)
      },
    )
  }
  if (needsNetwork) addEventListener('online', start)
  start()
}
