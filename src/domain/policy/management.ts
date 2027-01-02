import type { Permission } from '@contracts'

/** What makes a soldier an access manager, at organization scope with `any`, without expiry (D-059, D-158). */
export const ACCESS_MANAGEMENT_PERMISSIONS = [
  { resource: 'access_grants', action: 'create' },
  { resource: 'access_grants', action: 'delete' },
  { resource: 'roles', action: 'update' },
] as const satisfies readonly Permission[]
