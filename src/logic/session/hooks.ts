import type {
  AuthIdentity,
  AuthMode,
  LocalIdentityRequest,
  OnboardingState,
  Organization,
  Result,
  Session,
} from '@contracts'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toBootstrapInput, type ClaimOrganizationValues } from '../organization/claim'
import { QUERY_KEYS } from '../queries/client'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { usePorts } from '../runtime/context'
import type { LogicPorts } from '../ports'
import { forgetThisDevice } from '../shell/push'

// Hooks the UI reads the session through.

/**
 * The session. A soldier this tab still looks as, who may no longer be looked at as (archived since, or the
 * administrator is none any more), is let go: the app opens as who signed in, never on a refusal (D-507).
 */
async function readSession({ data, viewAs }: LogicPorts): Promise<Result<Session>> {
  const result = await data.session.current()
  if (result.ok || result.error.code !== 'forbidden' || viewAs === undefined || viewAs.current() === null) return result
  viewAs.choose(null)
  return data.session.current()
}

export function useSession(): Loaded<Session> {
  const ports = usePorts()
  return loaded(
    useQuery({
      queryKey: QUERY_KEYS.session,
      queryFn: () => unwrap(readSession(ports)),
    }),
  )
}

/** Only an `unlinked` session asks; the adapter refuses anyone else. */
export function useOnboarding(): Loaded<OnboardingState> {
  const { data } = usePorts()
  return loaded(
    useQuery({
      queryKey: QUERY_KEYS.onboarding,
      queryFn: () => unwrap(data.session.onboardingState()),
    }),
  )
}

/** The session's organization. NULL when the actor may not view it (`not_found`, D-046). */
export function useCurrentOrganization(): Loaded<Organization | null> {
  const { data } = usePorts()
  return loaded(
    useQuery({
      queryKey: QUERY_KEYS.organization,
      queryFn: async () => {
        const result = await data.repositories.organizations.current()
        if (!result.ok && result.error.code === 'not_found') return null
        return unwrap(Promise.resolve(result))
      },
    }),
  )
}

/** Which provider signs people in: the sign-in screen and the menu follow it (D-207). */
export function useAuthMode(): AuthMode {
  return usePorts().auth.mode
}

const NOT_THIS_PROVIDER: Result<never> = { ok: false, error: { code: 'forbidden' } }

/**
 * Identities that signed in on this device, for the dev switcher (D-006, D-048). Local mode only:
 * the screens show the switcher in no other mode, and another provider answers `forbidden`.
 */
export function useKnownIdentities(): Loaded<readonly AuthIdentity[]> {
  const { auth } = usePorts()
  return loaded(
    useQuery({
      queryKey: QUERY_KEYS.identities,
      queryFn: () => unwrap(auth.mode === 'local' ? auth.listIdentities() : Promise.resolve(NOT_THIS_PROVIDER)),
    }),
  )
}

/** Signing in as a development identity (D-006). Local mode only, like the switcher. */
export function useSignIn() {
  const { auth } = usePorts()
  const mutation = useMutation({
    mutationFn: (request: LocalIdentityRequest): Promise<Result<AuthIdentity>> =>
      auth.mode === 'local' ? auth.signInAs(request) : Promise.resolve(NOT_THIS_PROVIDER),
  })
  return { signIn: mutation.mutateAsync, isPending: mutation.isPending }
}

/**
 * Starts Google's sign-in (D-207). It answers once the redirect has started; the page then leaves,
 * and the session follows the identity when the browser returns.
 */
export function useGoogleSignIn() {
  const { auth } = usePorts()
  const mutation = useMutation({
    mutationFn: (): Promise<Result<null>> => (auth.mode === 'google' ? auth.signIn() : Promise.resolve(NOT_THIS_PROVIDER)),
  })
  return { signIn: mutation.mutateAsync, isPending: mutation.isPending }
}

/** Unsubscribes this device first, best effort, then signs out (D-358). */
export function useSignOut() {
  const { auth, push, data, viewAs, lastKnown, outbox, connection } = usePorts()
  const mutation = useMutation({
    mutationFn: async (): Promise<Result<null>> => {
      // Nobody leaves without the server (D-579), and nothing is undone on the way to finding out.
      if (connection?.current() === false) return { ok: false, error: { code: 'unavailable' } }
      // Who leaves is who signed in: whoever signs in next in this tab starts as themself (D-507).
      viewAs?.choose(null)
      await forgetThisDevice(push, data)
      const result = await auth.signOut()
      // Nobody left, and what waits to be sent is still theirs (D-579).
      if (!result.ok) return result
      // What this phone kept of the last time goes with the one it was kept for (D-543).
      await lastKnown?.forget()
      await outbox?.forget()
      return result
    },
  })
  return { signOut: mutation.mutateAsync, isPending: mutation.isPending }
}

export function useClaimOrganization() {
  const { data } = usePorts()
  const client = useQueryClient()
  const mutation = useMutation({
    mutationFn: (values: ClaimOrganizationValues): Promise<Result<Session>> =>
      data.commands.organizations.bootstrapOwner(toBootstrapInput(values)),
    onSuccess: (result) => {
      if (result.ok) client.setQueryData(QUERY_KEYS.session, result.value)
    },
  })
  return { claim: mutation.mutateAsync, isPending: mutation.isPending }
}
