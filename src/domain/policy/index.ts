export {
  createPolicyContext,
  isFixedTemplate,
  type EffectivePermission,
  type PermissionSource,
  type PolicyContext,
  type PolicyData,
} from './context'
export { can, canUnconstrained, holdersOf, missingPermissions, withinReach, type GrantLimits } from './can'
export { ACCESS_MANAGEMENT_PERMISSIONS } from './management'
export {
  accessGrantIssues,
  accessManagerIssues,
  accessManagers,
  isAdministrator,
} from './invariants'
export { grantScope, reachScope, resolveScope, scopeCovers, scopeWithin, type GrantScopeColumns, type ResolvedScope, type RoleReachColumns, type ScopeColumns } from './scope'
export {
  activeOverrideOn,
  archiveRankIssues,
  effectiveSeniority,
  seniorityOverrideOverlapIssues,
  type SeniorityOverrideSpan,
} from './seniority'
export {
  TARGET_KINDS_BY_RESOURCE,
  acceptsTarget,
  placementTarget,
  soldierTarget,
  EVERY_SOLDIER,
  unitTarget,
  type PolicyTargetKind,
} from './targets'
