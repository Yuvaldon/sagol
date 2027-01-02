import type {
  AuthIdentity,
  OnboardingState,
  OrganizationId,
  Session,
  SessionService,
  SoldierId,
} from '@contracts'
import { NAME_MATCH } from '@config'
import { compareInstants, isAdministrator, isInvited } from '@domain'
import type { BootstrapClaimant, LocalDependencies } from './dependencies'
import { matchDataOf } from './linkMatch'
import { loadPolicySnapshot } from './snapshot'
import { tableOf, type Store } from './store'
import { asResult, fail, parsedRow } from './failure'

// The session is derived from the identity on every call, never accepted from a caller (D-008).

const ONBOARDING_TABLES = ['organizations', 'soldiers', 'soldier_private', 'soldier_accounts', 'account_link_requests'] as const

/** What the session is derived from: who signed in, and whom an administrator looks as (D-507). */
export type SessionSource = Pick<LocalDependencies, 'database' | 'identity' | 'time' | 'viewAs'>

async function administers({ database, time }: SessionSource, soldierId: SoldierId, organizationId: OrganizationId): Promise<boolean> {
  const { context } = await loadPolicySnapshot(database, organizationId, time.now())
  return isAdministrator(context, soldierId)
}

/**
 * Who acts. With a soldier to look as, the actor is that soldier, for an administrator only, and a live soldier of the
 * same organization only (D-507): everything after this decides as it would for them. Anyone else is refused, never
 * answered as themself, so nothing runs with other powers than the screen shows.
 */
export async function resolveSession(source: SessionSource): Promise<Session> {
  const { database } = source
  const identity = source.identity.current()
  if (identity === null) return { status: 'signed_out' }
  const accounts = await tableOf(database, 'soldier_accounts')
    .where('auth_user_id')
    .equals(identity.auth_user_id)
    .toArray()
  const account = accounts.find((row) => row.revoked_at === null)
  if (account === undefined) return { status: 'unlinked', identity }
  const own = { status: 'linked', identity, soldier_id: account.soldier_id, organization_id: account.organization_id } as const
  const viewed = source.viewAs?.current() ?? null
  if (viewed === null || viewed === own.soldier_id) return own
  if (!(await administers(source, own.soldier_id, own.organization_id))) return fail({ code: 'forbidden' })
  const soldier = await tableOf(database, 'soldiers').get(viewed)
  if (soldier === undefined || soldier.organization_id !== own.organization_id || soldier.archived_at !== null) {
    return fail({ code: 'forbidden' })
  }
  return { ...own, soldier_id: viewed, administrator_id: own.soldier_id }
}

/** The session as the client reads it: an administrator is told that they may look as others, where the deploy offers it. */
async function currentSession(source: SessionSource): Promise<Session> {
  const session = await resolveSession(source)
  if (source.viewAs === undefined || session.status !== 'linked' || session.administrator_id !== undefined) return session
  const { soldier_id, organization_id } = session
  return (await administers(source, soldier_id, organization_id)) ? { ...session, administrator_id: soldier_id } : session
}

/** The soldier looked at as, read by the policy as one who joined (D-507); NULL for everyone's own session. */
export function viewedSoldier(session: Session): SoldierId | null {
  return session.status === 'linked' && session.administrator_id !== undefined && session.administrator_id !== session.soldier_id
    ? session.soldier_id
    : null
}

/** The actor of a read or command: `unauthenticated` or `account_not_linked` otherwise. */
export function requireLinked(session: Session): Extract<Session, { status: 'linked' }> {
  if (session.status === 'signed_out') return fail({ code: 'unauthenticated' })
  if (session.status === 'unlinked') return fail({ code: 'account_not_linked' })
  return session
}

/** The actor, for what belongs to the person who signed in and not to whom an administrator looks as (D-351, D-534). */
export async function requireOwnSession(source: SessionSource): Promise<Extract<Session, { status: 'linked' }>> {
  const actor = requireLinked(await resolveSession(source))
  return viewedSoldier(actor) === null ? actor : fail({ code: 'forbidden' })
}

/** Bootstrap rule (D-005, D-006, D-086): a verified identity the claimant accepts, no organization, no account. */
export async function bootstrapAllowed(
  database: Store,
  identity: AuthIdentity,
  claimant: BootstrapClaimant,
): Promise<boolean> {
  if (!identity.email_verified || !claimant(identity)) return false
  const [organizations, accounts] = await Promise.all([
    tableOf(database, 'organizations').count(),
    tableOf(database, 'soldier_accounts').count(),
  ])
  return organizations === 0 && accounts === 0
}

export function createSessionService(dependencies: LocalDependencies): SessionService {
  const { database, identity, changes, claimant, viewAs } = dependencies
  return {
    current: () => asResult(() => currentSession(dependencies)),

    onboardingState: () =>
      asResult((): Promise<OnboardingState> => {
        const current = identity.current()
        if (current === null) return fail({ code: 'unauthenticated' })
        return database.transaction('r', ONBOARDING_TABLES, async () => {
          const session = await resolveSession(dependencies)
          if (session.status === 'linked') return fail({ code: 'forbidden' })
          const requests = await tableOf(database, 'account_link_requests')
            .where('auth_user_id')
            .equals(current.auth_user_id)
            .toArray()
          const own = requests.map((row) => parsedRow('account_link_requests', row))
          const open = own.find((row) => row.status === 'pending') ?? null
          // The latest request alone answers (D-168): a rejection followed by a withdrawn request is not told.
          const latest = own.toSorted((a, b) => compareInstants(b.created_at, a.created_at) || b.id.localeCompare(a.id))[0]
          const rejected = open === null && latest?.status === 'rejected' ? latest : null
          const [organization] = await tableOf(database, 'organizations').toArray()
          const invited =
            current.email_verified &&
            organization !== undefined &&
            isInvited({ auth_user_id: current.auth_user_id, verified_email: current.email }, await matchDataOf(database, organization.id), NAME_MATCH)
          return {
            bootstrap_available: await bootstrapAllowed(database, current, claimant),
            open_request: open,
            last_rejected_at: rejected === null ? null : (rejected.reviewed_at ?? rejected.created_at),
            invited,
          }
        })
      }),

    subscribe(listener) {
      let latest = 0
      const emit = () => {
        latest += 1
        const mine = latest
        void asResult(() => currentSession(dependencies)).then((result) => {
          if (mine === latest && result.ok) listener(result.value)
        })
      }
      const stopIdentity = identity.subscribe(emit)
      const stopViewing = viewAs?.subscribe(emit)
      const stopChanges = changes.subscribe((rows) => {
        if (rows.some((change) => change.table === 'soldier_accounts')) emit()
      })
      return () => {
        latest += 1
        stopIdentity()
        stopViewing?.()
        stopChanges()
      }
    },
  }
}
