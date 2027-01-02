import { z } from 'zod'

// Closed vocabularies that code branches on. Each mirrors a CHECK list in
// docs/schema.sql (checked by the drift test). Anything users name, order or color is a
// row, never an enum.

export const UnitKind = z.enum(['standing', 'temporary'])
export type UnitKind = z.infer<typeof UnitKind>

export const SoldierStatus = z.enum(['active', 'inactive'])
export type SoldierStatus = z.infer<typeof SoldierStatus>

export const MembershipType = z.enum(['primary', 'attached'])
export type MembershipType = z.infer<typeof MembershipType>

/** `soldier_accounts.provider`. */
export const IdentityProvider = z.enum(['google', 'local'])
export type IdentityProvider = z.infer<typeof IdentityProvider>

export const AccountLinkRequestStatus = z.enum(['pending', 'approved', 'rejected', 'cancelled'])
export type AccountLinkRequestStatus = z.infer<typeof AccountLinkRequestStatus>

/** Scope anchor of rank bindings and access grants (D-028). */
export const ScopeAnchorType = z.enum([
  'self',
  'organization',
  'home_unit',
  'home_ancestor_steps',
  'home_ancestor_at_level',
  'unit',
  'soldier',
])
export type ScopeAnchorType = z.infer<typeof ScopeAnchorType>

/** A grant's anchors: a scope of its own, or `role`, the one its role is given with ("על מי", D-611). */
export const GrantAnchorType = z.enum([...ScopeAnchorType.options, 'role'])
export type GrantAnchorType = z.infer<typeof GrantAnchorType>

/** Over whom a role is given as a template (D-611): its holder, their unit at one level, or the whole organization. */
export const RoleReach = z.enum(['self', 'level', 'organization'])
export type RoleReach = z.infer<typeof RoleReach>

/** Anchors whose scope is a unit, so `include_descendants` may be set. */
export const UNIT_SCOPE_ANCHORS = [
  'home_unit',
  'home_ancestor_steps',
  'home_ancestor_at_level',
  'unit',
] as const satisfies readonly ScopeAnchorType[]

/** Compares the subject's EFFECTIVE seniority with the actor's (D-029). */
export const SubjectRankConstraint = z.enum(['any', 'junior', 'junior_or_equal'])
export type SubjectRankConstraint = z.infer<typeof SubjectRankConstraint>

export const TagSelectionMode = z.enum(['single', 'multiple'])
export type TagSelectionMode = z.infer<typeof TagSelectionMode>

/** How long a tag assignment holds: always, or for one rotation (D-260). */
export const TagLifetime = z.enum(['persistent', 'rotation'])
export type TagLifetime = z.infer<typeof TagLifetime>

export const AvailabilityEffect = z.enum(['unavailable', 'available'])
export type AvailabilityEffect = z.infer<typeof AvailabilityEffect>

export const LeaveStatus = z.enum(['pending', 'approved', 'rejected', 'cancelled'])
export type LeaveStatus = z.infer<typeof LeaveStatus>

export const LeaveEventType = z.enum([
  'created',
  'updated',
  'rescheduled',
  'approved',
  'rejected',
  'cancelled',
  'reopened',
])
export type LeaveEventType = z.infer<typeof LeaveEventType>

export const CommentVisibility = z.enum(['shared', 'internal'])
export type CommentVisibility = z.infer<typeof CommentVisibility>

export const RuleEnforcement = z.enum(['soft', 'hard'])
export type RuleEnforcement = z.infer<typeof RuleEnforcement>

export const RuleScopeMode = z.enum(['unit_tree', 'each_child', 'each_descendant_at_level'])
export type RuleScopeMode = z.infer<typeof RuleScopeMode>

export const RuleGroupBy = z.enum(['none', 'tag', 'command_rank'])
export type RuleGroupBy = z.infer<typeof RuleGroupBy>

export const RuleMetric = z.enum(['count', 'percent'])
export type RuleMetric = z.infer<typeof RuleMetric>

export const PropertyEntityType = z.enum(['soldier', 'unit', 'leave'])
export type PropertyEntityType = z.infer<typeof PropertyEntityType>

export const PropertyDataType = z.enum([
  'text',
  'number',
  'date',
  'boolean',
  'select',
  'multi_select',
  'soldier_ref',
  'unit_ref',
])
export type PropertyDataType = z.infer<typeof PropertyDataType>

/** Organization setting: what happens when an approved leave is moved (D-013, D-041). */
export const ReschedulePolicy = z.enum(['keep_if_can_approve', 'always_pending'])
export type ReschedulePolicy = z.infer<typeof ReschedulePolicy>

/** The color scheme the soldier chose: light (the default), dark, or the device's (D-181). */
export const Appearance = z.enum(['light', 'dark', 'system'])
export type Appearance = z.infer<typeof Appearance>

/** What a phone notification is about (D-351): an answer on one's own request, or a request awaiting one's approval. */
export const NotificationKind = z.enum(['my_request', 'awaiting_me'])
export type NotificationKind = z.infer<typeof NotificationKind>

/**
 * When a request awaiting one's approval is told (D-571): `each` at once; `dynamic` at once when it starts today or
 * tomorrow, and the rest in one summary a day.
 */
export const NotificationPace = z.enum(['each', 'dynamic'])
export type NotificationPace = z.infer<typeof NotificationPace>

/** What a row of the company's sheet says of itself (D-600): `other` is any word but the two that settle it. */
export const SheetRowStatus = z.enum(['approved', 'rejected', 'other'])
export type SheetRowStatus = z.infer<typeof SheetRowStatus>

/**
 * Why a run of the sync could not finish (D-600). `unreachable`: no answer, or one to ask again for. `refused`: the service
 * does not let the app into the file. `layout`: a tab or a heading is not where the app knows it. `full`: no empty row is left.
 * `other_file`: the link was made to another file than the one set here. `internal`: a fault of the app's own.
 */
export const SheetFailure = z.enum(['unreachable', 'refused', 'layout', 'full', 'other_file', 'internal'])
export type SheetFailure = z.infer<typeof SheetFailure>

/** What happened to one's own request, as a `my_request` notification names it (D-357). */
export const PushOutcome = z.enum(['created', 'approved', 'rejected', 'cancelled', 'rescheduled', 'reopened', 'comment', 'change_approved', 'change_declined'])
export type PushOutcome = z.infer<typeof PushOutcome>
