import { z } from 'zod'
import {
  AccessGrantId,
  AccountLinkRequestId,
  AvailabilityRuleId,
  CommandRankId,
  DeploymentId,
  LeaveBatchId,
  LeaveCommentId,
  LeaveId,
  LeaveTypeGroupId,
  LeaveTypeId,
  PropertyDefinitionId,
  RankRoleBindingId,
  RoleId,
  SeniorityOverrideId,
  SoldierAccountId,
  SoldierId,
  TagCategoryId,
  TagId,
  UnitId,
  UnitLevelId,
  UnitMembershipId,
} from '../common/ids'
import { checkDateRange } from '../common/refinements'
import type { AsyncResult, Unsubscribe } from '../common/result'
import { CalendarDate, ChangeSeq, Timestamp } from '../common/scalars'
import type { AccountLinkRequest, SoldierAccount, SoldierPreferencesRecord } from '../entities/accounts'
import type { SentAnnouncement, UnreadAnnouncement } from '../entities/announcements'
import type { Deployment, DeploymentMember } from '../entities/deployments'
import type { SheetOverview } from '../entities/sheet'
import type { Unit, UnitLevel } from '../entities/hierarchy'
import type {
  Leave,
  LeaveBatch,
  LeaveComment,
  LeaveNote,
  LeaveEvent,
  LeaveType,
  LeaveTypeGroup,
} from '../entities/leaves'
import type { Organization } from '../entities/organization'
import type { AccessGrant, RankRoleBinding, Role, RolePermission } from '../entities/permissions'
import type { PropertyDefinition } from '../entities/properties'
import type { ReportConfirmation } from '../entities/reports'
import type { AvailabilityRule } from '../entities/rules'
import { Soldier } from '../entities/soldiers'
import type { CommandRank, SeniorityOverride, SoldierPrivate, UnitMembership } from '../entities/soldiers'
import type { SoldierTag, Tag, TagCategory } from '../entities/tags'
import { AccountLinkRequestStatus, LeaveStatus } from '../enums'
import type { TableName } from '../tables'

// Read side of the data layer (ARCHITECTURE "Server-authoritative data layer").
// Every read is filtered by the domain policy inside the adapter: a row the actor may not
// view is absent from lists and answers `not_found` on `get` (D-046).
// In queries, a NULL list means "no restriction on this field".

// ------------------------------------------------------------------- queries

/** Reference data: unit levels, units, ranks, soldiers, roles, tags, leave types, ... */
export const ReferenceQuery = z.strictObject({ include_archived: z.boolean() })
export type ReferenceQuery = z.infer<typeof ReferenceQuery>

/** No filter (tables read in full, e.g. leave batches). */
export const EmptyQuery = z.strictObject({})
export type EmptyQuery = z.infer<typeof EmptyQuery>

/** Inclusive calendar window. */
export const DateWindow = z
  .strictObject({ start_date: CalendarDate, end_date: CalendarDate })
  .superRefine((window, ctx) => {
    checkDateRange(ctx, window.start_date, window.end_date, 'end_date')
  })
export type DateWindow = z.infer<typeof DateWindow>

/** Leaves overlapping the window; a NULL window means any dates (D-120). `ids` narrows to those leaves (D-373). */
export const LeaveQuery = z.strictObject({
  ids: z.array(LeaveId).nullable(),
  window: DateWindow.nullable(),
  soldier_ids: z.array(SoldierId).nullable(),
  statuses: z.array(LeaveStatus).nullable(),
  /** Only what waits for an answer: a request, or a change asked for on an approved leave (D-557). */
  waiting: z.literal(true).optional(),
})
export type LeaveQuery = z.infer<typeof LeaveQuery>

/** Memberships; with a window, those overlapping it. */
export const MembershipQuery = z.strictObject({
  soldier_ids: z.array(SoldierId).nullable(),
  unit_ids: z.array(UnitId).nullable(),
  window: DateWindow.nullable(),
})
export type MembershipQuery = z.infer<typeof MembershipQuery>

/** Rows keyed by soldier: private fields, tags, accounts. */
export const SoldierScopedQuery = z.strictObject({ soldier_ids: z.array(SoldierId).nullable() })
export type SoldierScopedQuery = z.infer<typeof SoldierScopedQuery>

export const SeniorityOverrideQuery = z.strictObject({
  soldier_ids: z.array(SoldierId).nullable(),
  include_revoked: z.boolean(),
})
export type SeniorityOverrideQuery = z.infer<typeof SeniorityOverrideQuery>

/** `include_inactive` adds revoked and expired grants. */
export const AccessGrantQuery = z.strictObject({
  grantee_soldier_ids: z.array(SoldierId).nullable(),
  include_inactive: z.boolean(),
})
export type AccessGrantQuery = z.infer<typeof AccessGrantQuery>

export const RolePermissionQuery = z.strictObject({ role_ids: z.array(RoleId).nullable() })
export type RolePermissionQuery = z.infer<typeof RolePermissionQuery>

export const AccountLinkRequestQuery = z.strictObject({
  statuses: z.array(AccountLinkRequestStatus).nullable(),
})
export type AccountLinkRequestQuery = z.infer<typeof AccountLinkRequestQuery>

/** Comments of one leave, oldest first. */
export const LeaveThreadQuery = z.strictObject({ leave_id: LeaveId })
export type LeaveThreadQuery = z.infer<typeof LeaveThreadQuery>

/** The actor's own note on one leave (D-534). */
export const OwnLeaveNoteQuery = z.strictObject({ leave_id: LeaveId })
export type OwnLeaveNoteQuery = z.infer<typeof OwnLeaveNoteQuery>

/**
 * Leave events written after a change number, of the given leaves or of any (D-373), in change order. A leave's
 * thread is `{ leave_ids: [id], after_seq: 0 }`.
 */
export const LeaveEventsQuery = z.strictObject({ leave_ids: z.array(LeaveId).nullable(), after_seq: ChangeSeq })
export type LeaveEventsQuery = z.infer<typeof LeaveEventsQuery>

/**
 * The updates on one soldier's own leaves since a time (D-352): the events and the comments, newest first. The policy
 * filters them as any read; a soldier asks for their own.
 */
export const LeaveFeedQuery = z.strictObject({ soldier_id: SoldierId, since: Timestamp })
export type LeaveFeedQuery = z.infer<typeof LeaveFeedQuery>

export const DeploymentMemberQuery = z.strictObject({
  deployment_ids: z.array(DeploymentId).nullable(),
})
export type DeploymentMemberQuery = z.infer<typeof DeploymentMemberQuery>

/** The daily report confirmations of the window's dates; NULL units means every unit (D-293). */
export const ReportConfirmationQuery = z.strictObject({
  window: DateWindow,
  unit_ids: z.array(UnitId).nullable(),
})
export type ReportConfirmationQuery = z.infer<typeof ReportConfirmationQuery>

/** Which of the units' reports the actor may confirm on the window's dates (D-293). */
export const ConfirmableReportQuery = z.strictObject({
  window: DateWindow,
  unit_ids: z.array(UnitId),
})
export type ConfirmableReportQuery = z.infer<typeof ConfirmableReportQuery>

/**
 * A unit's report of a date the actor may confirm now: the permission on the unit, and an open live rotation over it
 * on the date, read on the whole unit tree, which the actor may not see (D-293).
 */
export const ConfirmableReport = z.object({ unit_id: UnitId, report_date: CalendarDate })
export type ConfirmableReport = z.infer<typeof ConfirmableReport>

/** The sections of the rotations' reports on the window's dates, as the summary's reader counts them (D-303). */
export const ReportSectionQuery = z.strictObject({
  window: DateWindow,
  deployment_ids: z.array(DeploymentId),
})
export type ReportSectionQuery = z.infer<typeof ReportSectionQuery>

/**
 * How many unit sections the rotations' report holds on a date, read on the whole unit tree, which the actor may not
 * see: the units under a rotation that runs on the date and whose summary the actor reads, each holding an active
 * soldier on the date (D-303). `unseen` counts those of them the actor's own report does not head: no soldier of it is
 * one the actor views with their unit. Counts, so no unit outside the actor's view is named.
 */
export const ReportSectionCount = z.object({
  report_date: CalendarDate,
  sections: z.number().int().nonnegative(),
  unseen: z.number().int().nonnegative(),
})
export type ReportSectionCount = z.infer<typeof ReportSectionCount>

/** A soldier as "איתך היום" names them (D-478): who they are, and nothing of their leaves. */
export const PresentSoldier = Soldier.pick({ id: true, first_name: true, last_name: true })
export type PresentSoldier = z.infer<typeof PresentSoldier>

/**
 * Who of the actor's own unit, and the units under it, is on base today, beside the actor (D-478). Derived on each
 * read, never stored (D-019): the day is the organization's today, and the unit is the actor's primary unit on it.
 */
export const PresenceWithMe = z.object({
  date: CalendarDate,
  soldiers: z.array(PresentSoldier),
})
export type PresenceWithMe = z.infer<typeof PresenceWithMe>

/** Why a soldier is proposed for a link request (D-030, D-447). Shown to the reviewer only. */
export const LinkCandidateMatch = z.enum(['personal_id', 'email', 'name'])
export type LinkCandidateMatch = z.infer<typeof LinkCandidateMatch>

export const LinkCandidate = z.object({ soldier_id: SoldierId, match: LinkCandidateMatch })
export type LinkCandidate = z.infer<typeof LinkCandidate>

/** How ready a pending join request is for approval (D-447). Derived on every read, never stored (D-019). */
export const LinkReadiness = z.enum(['ready', 'needs_review', 'no_match'])
export type LinkReadiness = z.infer<typeof LinkReadiness>

/** Why a join request needs its own review (D-447). */
export const LinkReviewReason = z.enum([
  'personal_id_differs',
  'several_candidates',
  'email_and_id_differ',
  'invite_email_differs',
  'name_differs',
  'previously_unlinked',
])
export type LinkReviewReason = z.infer<typeof LinkReviewReason>

/**
 * A join request as its reviewer sees it (D-447): the candidates they may name, best first, and the readiness, judged
 * over every linkable soldier. Reviewers only; never the requester.
 */
export const LinkAssessment = z.discriminatedUnion('readiness', [
  z.object({ readiness: z.literal(LinkReadiness.enum.ready), candidates: z.array(LinkCandidate) }),
  z.object({
    readiness: z.literal(LinkReadiness.enum.needs_review),
    reason: LinkReviewReason,
    candidates: z.array(LinkCandidate),
  }),
  z.object({ readiness: z.literal(LinkReadiness.enum.no_match), candidates: z.array(LinkCandidate) }),
])
export type LinkAssessment = z.infer<typeof LinkAssessment>

// -------------------------------------------------------------- repositories

/** A table whose rows have a single id. */
export interface EntityRepository<Row, Id, Query> {
  get(id: Id): AsyncResult<Row>
  list(query: Query): AsyncResult<Row[]>
}

/** A table keyed by a composite key: read as lists only. */
export interface ListRepository<Row, Query> {
  list(query: Query): AsyncResult<Row[]>
}

/** One entry per table of `TABLE_SCHEMAS` (checked by a type test). */
export interface DataRepositories {
  /** The session's organization (D-045). */
  organizations: { current(): AsyncResult<Organization> }
  unit_levels: EntityRepository<UnitLevel, UnitLevelId, ReferenceQuery>
  units: EntityRepository<Unit, UnitId, ReferenceQuery>
  command_ranks: EntityRepository<CommandRank, CommandRankId, ReferenceQuery>
  soldiers: EntityRepository<Soldier, SoldierId, ReferenceQuery> & {
    /**
     * "איתך היום" (D-478): for who holds `presence:view` on themself, the names of who of their own unit and the units
     * under it is on base today, beside themself. NULL for a holder with no unit today; `forbidden` without the
     * permission. It answers no leave, no type and no day but today, also of soldiers whose records the holder may
     * not read.
     */
    presentWithMe(): AsyncResult<PresenceWithMe | null>
  }
  /** Keyed by soldier id. Needs `soldier_private:view` (D-018). */
  soldier_private: EntityRepository<SoldierPrivate, SoldierId, SoldierScopedQuery>
  seniority_overrides: EntityRepository<SeniorityOverride, SeniorityOverrideId, SeniorityOverrideQuery>
  unit_memberships: EntityRepository<UnitMembership, UnitMembershipId, MembershipQuery>
  soldier_accounts: EntityRepository<SoldierAccount, SoldierAccountId, SoldierScopedQuery>
  account_link_requests: EntityRepository<
    AccountLinkRequest,
    AccountLinkRequestId,
    AccountLinkRequestQuery
  > & {
    /** Candidate soldiers for a request (D-030). Reviewers only; never the requester. */
    candidates(id: AccountLinkRequestId): AsyncResult<LinkCandidate[]>
    /** The candidates with the request's readiness (D-447). Reviewers only; never the requester. */
    assessment(id: AccountLinkRequestId): AsyncResult<LinkAssessment>
  }
  /** The signed-in soldier's own row; NULL until first saved. */
  soldier_preferences: { mine(): AsyncResult<SoldierPreferencesRecord | null> }
  roles: EntityRepository<Role, RoleId, ReferenceQuery>
  role_permissions: ListRepository<RolePermission, RolePermissionQuery>
  rank_role_bindings: EntityRepository<RankRoleBinding, RankRoleBindingId, ReferenceQuery>
  access_grants: EntityRepository<AccessGrant, AccessGrantId, AccessGrantQuery>
  tag_categories: EntityRepository<TagCategory, TagCategoryId, ReferenceQuery>
  tags: EntityRepository<Tag, TagId, ReferenceQuery>
  soldier_tags: ListRepository<SoldierTag, SoldierScopedQuery>
  leave_type_groups: EntityRepository<LeaveTypeGroup, LeaveTypeGroupId, ReferenceQuery>
  leave_types: EntityRepository<LeaveType, LeaveTypeId, ReferenceQuery>
  leave_batches: EntityRepository<LeaveBatch, LeaveBatchId, EmptyQuery>
  leaves: EntityRepository<Leave, LeaveId, LeaveQuery>
  leave_events: ListRepository<LeaveEvent, LeaveEventsQuery> & {
    feed(query: LeaveFeedQuery): AsyncResult<LeaveEvent[]>
  }
  /** Internal comments only with `internal_comments:view`. */
  leave_comments: EntityRepository<LeaveComment, LeaveCommentId, LeaveThreadQuery> & {
    feed(query: LeaveFeedQuery): AsyncResult<LeaveComment[]>
  }
  announcements: {
    /** The messages the signed-in soldier has not read, the oldest first (D-576). */
    unread(): AsyncResult<UnreadAnnouncement[]>
    /** What was sent and not taken back, the newest first; `forbidden` to who may not send. */
    sent(): AsyncResult<SentAnnouncement[]>
  }
  /** The sync to the company's sheet (D-600); NULL for who may not see it and where no sheet is offered. */
  sheet: { overview(): AsyncResult<SheetOverview | null> }
  /** The actor's own and nobody else's, whatever they may see; NULL until written. Refused to who looks as another soldier (D-534). */
  leave_notes: { mine(query: OwnLeaveNoteQuery): AsyncResult<LeaveNote | null> }
  deployments: EntityRepository<Deployment, DeploymentId, ReferenceQuery>
  deployment_members: ListRepository<DeploymentMember, DeploymentMemberQuery>
  availability_rules: EntityRepository<AvailabilityRule, AvailabilityRuleId, ReferenceQuery>
  property_definitions: EntityRepository<PropertyDefinition, PropertyDefinitionId, ReferenceQuery>
  /** Readable by who views the unit, may confirm it, or owns the report of a rotation over it (D-293). */
  report_confirmations: ListRepository<ReportConfirmation, ReportConfirmationQuery> & {
    confirmable(query: ConfirmableReportQuery): AsyncResult<ConfirmableReport[]>
    sections(query: ReportSectionQuery): AsyncResult<ReportSectionCount[]>
  }
  /** The organization's last change number (D-373). Any member reads it; it is a number, not a row. */
  change_counters: { current(): AsyncResult<ChangeSeq> }
}

// ------------------------------------------------------------------- changes

/**
 * Rows changed by one committed write. `ids` are the row ids; for composite-key tables
 * (role_permissions, soldier_tags, deployment_members, soldier_private) they are the
 * owning row's id (role, soldier, deployment, soldier).
 */
export type DataChange = { table: TableName; ids: readonly string[] }

/** One live source of truth across views and tabs (ARCHITECTURE). */
export interface ChangeFeed {
  subscribe(listener: (changes: readonly DataChange[]) => void): Unsubscribe
}
