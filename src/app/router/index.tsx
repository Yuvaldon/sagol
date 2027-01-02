import { ROUTES, type RoutePath } from '@config'
import type { AuthIdentity, Session, SoldierId } from '@contracts'
import { WorkspaceSearch, useSession } from '@logic'
import {
  Navigate,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
  useLocation,
} from '@tanstack/react-router'
import { EntryVeil, FailureScreen, LoadingScreen, OnboardingScreen, SignInScreen, TestingTools, WorkspaceScreen } from '@ui'

// One workspace route, plus sign-in and onboarding outside it (D-023). The session decides which
// one applies: a URL never gets anyone past the adapter, it only decides what to show.

function destinationOf(session: Session): RoutePath {
  if (session.status === 'signed_out') return ROUTES.signIn
  return session.status === 'unlinked' ? ROUTES.onboarding : ROUTES.workspace
}

function SessionGate() {
  const session = useSession()
  const pathname = useLocation({ select: (location) => location.pathname })
  const destination = session.status === 'ready' ? destinationOf(session.value) : null
  return (
    <>
      {session.status === 'loading' ? (
        <LoadingScreen />
      ) : session.status === 'failed' ? (
        <FailureScreen error={session.error} />
      ) : pathname !== destination && destination !== null ? (
        // The search stays, so a deep link to a panel survives signing in (D-092).
        <Navigate to={destination} search={true} replace />
      ) : (
        // The testing tools stand beside every screen, so the way back from another soldier is never lost with one (D-507).
        <>
          <Outlet />
          <TestingTools />
        </>
      )}
      {/* It sees the way from one screen to the other, so it stays through all of them (D-548). */}
      <EntryVeil place={destination} />
    </>
  )
}

function useSignedInIdentity(): AuthIdentity | null {
  const session = useSession()
  if (session.status !== 'ready' || session.value.status === 'signed_out') return null
  return session.value.identity
}

function OnboardingRoute() {
  const identity = useSignedInIdentity()
  return identity === null ? null : <OnboardingScreen identity={identity} />
}

function useActor(): SoldierId | null {
  const session = useSession()
  return session.status === 'ready' && session.value.status === 'linked' ? session.value.soldier_id : null
}

function WorkspaceRoute() {
  const identity = useSignedInIdentity()
  const actor = useActor()
  // Another soldier is another workspace: nothing chosen or typed in one is carried to the other (D-507).
  return identity === null ? null : <WorkspaceScreen key={actor} identity={identity} />
}

const rootRoute = createRootRoute({ component: SessionGate, validateSearch: WorkspaceSearch })

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.workspace, component: WorkspaceRoute }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.signIn, component: SignInScreen }),
  createRoute({ getParentRoute: () => rootRoute, path: ROUTES.onboarding, component: OnboardingRoute }),
])

const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

export function AppRouter() {
  return <RouterProvider router={router} />
}
