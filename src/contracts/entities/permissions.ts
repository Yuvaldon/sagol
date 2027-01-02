import { z } from 'zod'
import { auditColumns } from '../common/audit'
import {
  AccessGrantId,
  CommandRankId,
  OrganizationId,
  RankRoleBindingId,
  RoleId,
  SoldierId,
  UnitId,
  UnitLevelId,
} from '../common/ids'
import { SchemaIssue } from '../common/issues'
import { checkReach, checkScope } from '../common/refinements'
import { ColorKey, Integer, Text, Timestamp, label } from '../common/scalars'
import { GrantAnchorType, RoleReach, ScopeAnchorType, SubjectRankConstraint } from '../enums'
import { Permission, PermissionAction, PermissionResource } from '../permissions'

/** Columns of `roles`, without row checks. */
export const RoleColumns = z.object({
  id: RoleId,
  organization_id: OrganizationId,
  name: label(100),
  description: Text.nullable(),
  color_key: ColorKey.nullable(),
  /** Over whom it is given as a template; NULL: it is not one yet (D-610). */
  reach: RoleReach.nullable(),
  reach_level_id: UnitLevelId.nullable(),
  ...auditColumns,
})

/** `roles`: user-defined permission sets (D-003), each a template once it says over whom (D-610). */
export const Role = RoleColumns.superRefine((row, ctx) => {
  checkReach(ctx, row)
})
export type Role = z.infer<typeof Role>

/** `role_permissions`. Only the pairs of D-040 are valid. */
export const RolePermission = z
  .object({
    role_id: RoleId,
    organization_id: OrganizationId,
    resource: PermissionResource,
    action: PermissionAction,
  })
  .superRefine((row, ctx) => {
    if (Permission.safeParse(row).success) return
    ctx.addIssue({
      code: 'custom',
      message: SchemaIssue.enum.invalid_permission_pair,
      path: ['action'],
    })
  })
export type RolePermission = z.infer<typeof RolePermission>

/** Scope columns shared by rank bindings and access grants (D-028). */
export const scopeColumns = {
  anchor_type: ScopeAnchorType,
  anchor_unit_id: UnitId.nullable(),
  anchor_soldier_id: SoldierId.nullable(),
  anchor_level_id: UnitLevelId.nullable(),
  anchor_steps: Integer.min(1).nullable(),
  include_descendants: z.boolean(),
  subject_rank_constraint: SubjectRankConstraint,
}

/** Columns of `rank_role_bindings`, without row checks. */
export const RankRoleBindingColumns = z.object({
  id: RankRoleBindingId,
  organization_id: OrganizationId,
  command_rank_id: CommandRankId,
  role_id: RoleId,
  ...scopeColumns,
  ...auditColumns,
})

/** `rank_role_bindings`: default roles of a command rank, general per rank. */
export const RankRoleBinding = RankRoleBindingColumns.superRefine((row, ctx) => {
  checkScope(ctx, row)
})
export type RankRoleBinding = z.infer<typeof RankRoleBinding>

/** Columns of `access_grants`, without row checks. */
export const AccessGrantColumns = z.object({
  id: AccessGrantId,
  organization_id: OrganizationId,
  grantee_soldier_id: SoldierId,
  role_id: RoleId,
  ...scopeColumns,
  /** `role`: over whom the role says, whatever it says later (D-610). */
  anchor_type: GrantAnchorType,
  valid_from: Timestamp,
  /** NULL = until revoked. */
  valid_to: Timestamp.nullable(),
  reason: Text.nullable(),
  /** NULL only for bootstrap. */
  granted_by: SoldierId.nullable(),
  granted_at: Timestamp,
  revoked_at: Timestamp.nullable(),
  revoked_by: SoldierId.nullable(),
  /** Set while it is switched off: it gives nothing, and is kept (D-610). */
  paused_at: Timestamp.nullable(),
  paused_by: SoldierId.nullable(),
})

/**
 * `access_grants`: explicit, time-bounded, revocable grants to one soldier.
 * `valid_to > valid_from` compares instants, so domain checks it (D-042).
 */
export const AccessGrant = AccessGrantColumns.superRefine((row, ctx) => {
  checkScope(ctx, row)
})
export type AccessGrant = z.infer<typeof AccessGrant>
