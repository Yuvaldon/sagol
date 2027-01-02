import { TODAY } from '@config'
import type { DataChange, TableName } from '@contracts'
import { QueryClient, type QueryKey } from '@tanstack/react-query'

// The query cache. It holds what the adapter answered and never decides anything by itself. The
// change feed tells it when an answer is out of date, so it needs no timers (ARCHITECTURE).

const TABLE_SCOPE = 'table'

export const QUERY_KEYS = {
  session: ['session'],
  identities: ['identities'],
  onboarding: ['onboarding'],
  organization: [TABLE_SCOPE, 'organizations'],
  unitLevels: [TABLE_SCOPE, 'unit_levels'],
  units: [TABLE_SCOPE, 'units'],
  commandRanks: [TABLE_SCOPE, 'command_ranks'],
  soldiers: [TABLE_SCOPE, 'soldiers'],
  /** "איתך היום" (D-478): under `soldiers`, so a change to them asks again. */
  presentWithMe: [TABLE_SCOPE, 'soldiers', 'present_with_me'],
  soldierPrivate: [TABLE_SCOPE, 'soldier_private'],
  unitMemberships: [TABLE_SCOPE, 'unit_memberships'],
  soldierPreferences: [TABLE_SCOPE, 'soldier_preferences'],
  accountLinkRequests: [TABLE_SCOPE, 'account_link_requests'],
  tagCategories: [TABLE_SCOPE, 'tag_categories'],
  tags: [TABLE_SCOPE, 'tags'],
  soldierTags: [TABLE_SCOPE, 'soldier_tags'],
  propertyDefinitions: [TABLE_SCOPE, 'property_definitions'],
  leaveTypeGroups: [TABLE_SCOPE, 'leave_type_groups'],
  leaveTypes: [TABLE_SCOPE, 'leave_types'],
  leaves: [TABLE_SCOPE, 'leaves'],
  leaveEvents: [TABLE_SCOPE, 'leave_events'],
  leaveComments: [TABLE_SCOPE, 'leave_comments'],
  leaveNotes: [TABLE_SCOPE, 'leave_notes'],
  announcements: [TABLE_SCOPE, 'announcements'],
  /** Under the link, which every run of the sync writes (D-600). */
  companySheet: [TABLE_SCOPE, 'sheet_links'],
  availabilityRules: [TABLE_SCOPE, 'availability_rules'],
  leaveBatches: [TABLE_SCOPE, 'leave_batches'],
  deployments: [TABLE_SCOPE, 'deployments'],
  deploymentMembers: [TABLE_SCOPE, 'deployment_members'],
  seniorityOverrides: [TABLE_SCOPE, 'seniority_overrides'],
  soldierAccounts: [TABLE_SCOPE, 'soldier_accounts'],
  roles: [TABLE_SCOPE, 'roles'],
  rolePermissions: [TABLE_SCOPE, 'role_permissions'],
  rankRoleBindings: [TABLE_SCOPE, 'rank_role_bindings'],
  accessGrants: [TABLE_SCOPE, 'access_grants'],
  reportConfirmations: [TABLE_SCOPE, 'report_confirmations'],
  /** Every table at once: an import may write to any of them (D-171). */
  tables: [TABLE_SCOPE],
  can: ['can'],
} as const satisfies Record<string, QueryKey>

/** Queries that survive a change of identity: they describe the device, not the actor's data. */
const IDENTITY_INDEPENDENT = new Set<unknown>([QUERY_KEYS.session[0], QUERY_KEYS.identities[0]])

/** Tables the onboarding answer reads. */
const ONBOARDING_TABLES: ReadonlySet<TableName> = new Set<TableName>([
  'organizations',
  'soldier_accounts',
  'account_link_requests',
])

/** Tables a link request's candidates and visibility are computed from (D-149). */
const LINK_REQUEST_TABLES: ReadonlySet<TableName> = new Set<TableName>([
  'soldiers',
  'soldier_private',
  'soldier_accounts',
  'unit_memberships',
  'access_grants',
])

/**
 * Tables, beside the policy's, the daily reports' confirmations are read with: which the actor may confirm (D-293), and
 * what changed since each (D-373).
 */
const CONFIRMABLE_TABLES: ReadonlySet<TableName> = new Set<TableName>(['deployments', 'leaves', 'leave_events'])

/** Tables, beside the policy's, who is on base with the actor is computed from (D-478); asked again after a wait (D-479). */
const PRESENCE_TABLES: ReadonlySet<TableName> = new Set<TableName>(['leaves', 'leave_types'])

/**
 * Tables the policy is computed from (D-053 … D-058). Every list the adapter answers is filtered by the policy, so a change
 * to one of them can change what any list holds.
 */
const POLICY_TABLES: ReadonlySet<TableName> = new Set<TableName>([
  'organizations',
  'units',
  'soldiers',
  'command_ranks',
  'seniority_overrides',
  'unit_memberships',
  'soldier_accounts',
  'roles',
  'role_permissions',
  'rank_role_bindings',
  'access_grants',
])

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // IndexedDB answers offline, and the adapter's answer is final: a refusal is not retried.
        networkMode: 'always',
        retry: false,
        // Nor when another view of the same read mounts: a view that hides a pending read and shows a refused one
        // would otherwise ask again at network speed (OI-290). A change still refreshes it (invalidateChanged).
        retryOnMount: false,
        refetchOnWindowFocus: false,
        staleTime: Infinity,
      },
      mutations: { networkMode: 'always', retry: false },
    },
  })
}

/**
 * Asks a read again after a change. A refused read no view shows is dropped instead: it is not asked again when a view
 * of it mounts (D-334), so the next view reads it afresh, under the change.
 */
function refresh(client: QueryClient, queryKey: QueryKey): void {
  client.removeQueries({ queryKey, type: 'inactive', predicate: (query) => query.state.status === 'error' })
  void client.invalidateQueries({ queryKey })
}

/** Everything again, as after a time with no connection: what could not be read then, and what may have changed since. */
export function refreshEverything(client: QueryClient): void {
  refresh(client, [])
}

/** The pending refresh of "איתך היום" per cache: changes inside its wait share one read (D-479). */
const presenceRefreshes = new WeakMap<QueryClient, ReturnType<typeof setTimeout>>()

function refreshPresenceSoon(client: QueryClient): void {
  if (presenceRefreshes.has(client)) return
  presenceRefreshes.set(
    client,
    setTimeout(() => {
      presenceRefreshes.delete(client)
      refresh(client, QUERY_KEYS.presentWithMe)
    }, TODAY.withMeRefreshMs),
  )
}

export function invalidateChanged(client: QueryClient, changes: readonly DataChange[]): void {
  const policyChanged = changes.some((change) => POLICY_TABLES.has(change.table))
  if (policyChanged) refresh(client, [TABLE_SCOPE])
  for (const change of changes) {
    if (ONBOARDING_TABLES.has(change.table)) refresh(client, QUERY_KEYS.onboarding)
    // Under a policy change, the whole table scope above covers these already.
    if (policyChanged) continue
    refresh(client, [TABLE_SCOPE, change.table])
    if (LINK_REQUEST_TABLES.has(change.table)) refresh(client, QUERY_KEYS.accountLinkRequests)
    if (CONFIRMABLE_TABLES.has(change.table)) refresh(client, QUERY_KEYS.reportConfirmations)
    if (PRESENCE_TABLES.has(change.table)) refreshPresenceSoon(client)
  }
  // Many tables feed the policy, and a hint is cheap to ask again (D-091).
  if (changes.length > 0) refresh(client, QUERY_KEYS.can)
}

/** Nothing one identity read may stay visible to the next one. */
export function forgetIdentityData(client: QueryClient): void {
  client.removeQueries({ predicate: (query) => !IDENTITY_INDEPENDENT.has(query.queryKey[0]) })
}
