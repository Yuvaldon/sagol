import { z } from 'zod'
import { auditColumns, createdColumns, updatedColumns } from '../common/audit'
import {
  AvailabilityRuleId,
  DeploymentId,
  LeaveBatchId,
  LeaveCommentId,
  LeaveEventId,
  LeaveId,
  LeaveNoteId,
  LeaveTypeGroupId,
  LeaveTypeId,
  OrganizationId,
  SoldierId,
} from '../common/ids'
import { checkDateRange } from '../common/refinements'
import {
  CalendarDate,
  ChangeSeq,
  ColorKey,
  IconKey,
  Integer,
  JsonValue,
  Text,
  Timestamp,
  label,
} from '../common/scalars'
import { AvailabilityEffect, CommentVisibility, LeaveEventType, LeaveStatus } from '../enums'
import { PropertyValues } from './hierarchy'

/** `leave_type_groups`: user-defined categories (vacation, course, mission, ...). */
export const LeaveTypeGroup = z.object({
  id: LeaveTypeGroupId,
  organization_id: OrganizationId,
  name: label(100),
  /** The organization's built-in "סבב יציאות" group: one per organization, never archived (D-345, D-347). */
  is_rotation_leave: z.boolean(),
  sort_order: Integer,
  ...auditColumns,
})
export type LeaveTypeGroup = z.infer<typeof LeaveTypeGroup>

/** `leave_types`: user-managed, nothing predefined (D-032). */
export const LeaveType = z.object({
  id: LeaveTypeId,
  organization_id: OrganizationId,
  group_id: LeaveTypeGroupId.nullable(),
  name: label(100),
  color_key: ColorKey,
  icon_key: IconKey.nullable(),
  availability_effect: AvailabilityEffect,
  requires_reason: z.boolean(),
  sort_order: Integer,
  ...auditColumns,
})
export type LeaveType = z.infer<typeof LeaveType>

/** `leave_batches`: leaves created together (collective leave, rotation round). */
export const LeaveBatch = z.object({
  id: LeaveBatchId,
  organization_id: OrganizationId,
  name: label(255),
  description: Text.nullable(),
  ...createdColumns,
})
export type LeaveBatch = z.infer<typeof LeaveBatch>

/** The days a soldier asks for on a leave of their own that was approved (D-557). */
export const AskedChange = z
  .object({ start_date: CalendarDate, end_date: CalendarDate })
  .superRefine((asked, ctx) => {
    checkDateRange(ctx, asked.start_date, asked.end_date, 'end_date')
  })
export type AskedChange = z.infer<typeof AskedChange>

/** Columns of `leaves`, without row checks. */
export const LeaveColumns = z.object({
  id: LeaveId,
  organization_id: OrganizationId,
  soldier_id: SoldierId,
  leave_type_id: LeaveTypeId,
  batch_id: LeaveBatchId.nullable(),
  /** The rotation the request belongs to (D-216): the soldier is its member and the dates fall within theirs. */
  deployment_id: DeploymentId,
  start_date: CalendarDate,
  end_date: CalendarDate,
  status: LeaveStatus,
  /** NULL = use the effect of the leave type (D-032). */
  availability_effect_override: AvailabilityEffect.nullable(),
  reason: Text.nullable(),
  reviewed_by: SoldierId.nullable(),
  reviewed_at: Timestamp.nullable(),
  properties: PropertyValues,
  /** Waits for an answer while the leave stays approved on its own days; NULL when nothing is asked (D-557). */
  asked_change: AskedChange.nullable(),
  ...createdColumns,
  ...updatedColumns,
})

/**
 * `leaves`: whole days, `end_date` inclusive, overlaps allowed (D-012).
 * Leaves are cancelled, never archived (D-017).
 */
export const Leave = LeaveColumns.superRefine((row, ctx) => {
  checkDateRange(ctx, row.start_date, row.end_date, 'end_date')
})
export type Leave = z.infer<typeof Leave>

/** Before/after of one changed field in a leave event. */
export const FieldChange = z.object({ before: JsonValue, after: JsonValue })
export type FieldChange = z.infer<typeof FieldChange>

/** `leave_events`: append-only audit trail. */
export const LeaveEvent = z.object({
  id: LeaveEventId,
  organization_id: OrganizationId,
  leave_id: LeaveId,
  actor_id: SoldierId,
  event_type: LeaveEventType,
  from_status: LeaveStatus.nullable(),
  to_status: LeaveStatus.nullable(),
  /** Keyed by `leaves` column name. */
  changes: z.record(z.string(), FieldChange),
  /** Soft rules knowingly overridden (D-014). */
  acknowledged_rule_ids: z.array(AvailabilityRuleId),
  /** Commit-ordered change number in the organization (D-373). */
  change_seq: ChangeSeq,
  created_at: Timestamp,
})
export type LeaveEvent = z.infer<typeof LeaveEvent>

/** `leave_comments`. `internal` visibility requires the internal_comments resource. */
export const LeaveComment = z.object({
  id: LeaveCommentId,
  organization_id: OrganizationId,
  leave_id: LeaveId,
  author_id: SoldierId,
  body: Text.trim().min(1),
  visibility: CommentVisibility,
  created_at: Timestamp,
  edited_at: Timestamp.nullable(),
  archived_at: Timestamp.nullable(),
})
export type LeaveComment = z.infer<typeof LeaveComment>

/**
 * `leave_notes`: what who declined a request wrote for themself (D-534), one per person and leave. Only its author is
 * ever answered with it, an administrator included: no permission opens it, and it is in no export, notice or history.
 */
export const LeaveNote = z.object({
  id: LeaveNoteId,
  organization_id: OrganizationId,
  leave_id: LeaveId,
  author_id: SoldierId,
  body: Text.trim().min(1),
  updated_at: Timestamp,
})
export type LeaveNote = z.infer<typeof LeaveNote>
