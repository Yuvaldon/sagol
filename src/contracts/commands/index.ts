import type { AsyncResult } from '../common/result'
import type { IdentitySource, Session, SessionPermissions, SessionService, TimeSource } from '../auth'
import type { AccountLinkRequest, SoldierAccount, SoldierPreferencesRecord } from '../entities/accounts'
import type { Announcement } from '../entities/announcements'
import type { Deployment, DeploymentMember } from '../entities/deployments'
import type { Unit, UnitLevel } from '../entities/hierarchy'
import type { SheetLink, SheetPerson } from '../entities/sheet'
import type { Leave, LeaveBatch, LeaveComment, LeaveNote, LeaveType, LeaveTypeGroup } from '../entities/leaves'
import type { Organization } from '../entities/organization'
import type { AccessGrant, RankRoleBinding, Role } from '../entities/permissions'
import type { PropertyDefinition } from '../entities/properties'
import type { ReportConfirmation } from '../entities/reports'
import type { AvailabilityRule } from '../entities/rules'
import type {
  CommandRank,
  SeniorityOverride,
  Soldier,
  SoldierPrivate,
  UnitMembership,
} from '../entities/soldiers'
import type { SoldierTag, Tag, TagCategory } from '../entities/tags'
import type {
  AccountLinkResult,
  CancelAccountLinkRequestInput,
  RequestAccountLinkInput,
  ReviewAccountLinkInput,
  RevokeAccountLinkInput,
  SubscribePushInput,
  UnsubscribePushInput,
  UpdateMyPreferencesInput,
} from '../inputs/accounts'
import type { AnnouncementRef, SendAnnouncementInput } from '../inputs/announcements'
import type { LinkSheetInput, MatchSheetPersonInput, OverruleSheetInput, SetSheetActiveInput } from '../inputs/sheet'
import type {
  ArchiveDeploymentInput,
  CloseDeploymentInput,
  CreateDeploymentInput,
  ReopenDeploymentInput,
  SetDeploymentMembersInput,
  UpdateDeploymentInput,
} from '../inputs/deployments'
import type { ConfirmDayReportInput } from '../inputs/reports'
import type {
  ArchiveUnitInput,
  RestoreUnitInput,
  RestoreUnitLevelInput,
  ArchiveUnitLevelInput,
  CreateUnitInput,
  CreateUnitLevelInput,
  MoveUnitInput,
  ReorderUnitLevelsInput,
  ReorderUnitsInput,
  UpdateUnitInput,
  UpdateUnitLevelInput,
} from '../inputs/hierarchy'
import type {
  AnswerLeaveChangeInput,
  AskLeaveChangeInput,
  AddLeaveCommentInput,
  ArchiveLeaveCommentInput,
  ArchiveLeaveTypeGroupInput,
  ArchiveLeaveTypeInput,
  RestoreLeaveTypeGroupInput,
  RestoreLeaveTypeInput,
  SaveLeaveNoteInput,
  CreateLeaveBatchInput,
  CreateLeavesForSoldiersInput,
  CreateLeavesInput,
  CreateLeaveInput,
  CreateLeaveTypeGroupInput,
  CreateLeaveTypeInput,
  DuplicateLeaveInput,
  EditLeaveCommentInput,
  ReorderLeaveTypeGroupsInput,
  ReorderLeaveTypesInput,
  TransitionLeaveInput,
  UpdateLeaveInput,
  UpdateLeaveTypeGroupInput,
  UpdateLeaveTypeInput,
} from '../inputs/leaves'
import type { BootstrapOwnerInput, UpdateOrganizationInput } from '../inputs/organization'
import type {
  ArchiveRankRoleBindingInput,
  ArchiveRoleInput,
  CreateRankRoleBindingInput,
  CreateRoleInput,
  AssignAccessInput,
  GrantAccessInput,
  RevokeAccessInput,
  SetAccessActiveInput,
  UpdateRankRoleBindingInput,
  UpdateRoleInput,
} from '../inputs/permissions'
import type {
  ArchivePropertyDefinitionInput,
  RestorePropertyDefinitionInput,
  CreatePropertyDefinitionInput,
  ReorderPropertyDefinitionsInput,
  UpdatePropertyDefinitionInput,
} from '../inputs/properties'
import type {
  ArchiveAvailabilityRuleInput,
  RestoreAvailabilityRuleInput,
  CreateAvailabilityRuleInput,
  UpdateAvailabilityRuleInput,
} from '../inputs/rules'
import type {
  ArchiveCommandRankInput,
  ArchiveSoldierInput,
  RestoreCommandRankInput,
  RestoreSoldierInput,
  ChangeMembershipInput,
  CreateCommandRankInput,
  CreateSeniorityOverrideInput,
  CreateSoldierInput,
  RevokeSeniorityOverrideInput,
  SetSoldierTagsInput,
  UpdateCommandRankInput,
  UpdateSoldierInput,
  UpdateSoldierPrivateInput,
} from '../inputs/soldiers'
import type {
  ArchiveTagCategoryInput,
  ArchiveTagInput,
  RestoreTagCategoryInput,
  RestoreTagInput,
  CreateTagCategoryInput,
  CreateTagInput,
  ReorderTagCategoriesInput,
  ReorderTagsInput,
  UpdateTagCategoryInput,
  UpdateTagInput,
} from '../inputs/tags'
import type { ImportBatchInput, ImportReport, OrganizationExport } from '../inputs/transfer'
import type { ChangeFeed, DataRepositories } from '../repositories'

// Write side of the data layer: workflow changes are commands, not field updates (D-008).
// Each command parses its input with the contract schema, then checks integrity, policy and
// domain invariants inside one transaction, bumps versions, writes audit events and
// returns the rows it wrote. The actor is the session's soldier, never an argument.

/** One command: input in, written row(s) or an error out. */
export type Command<Input, Output> = (input: Input) => AsyncResult<Output>

/** create / update / archive of a mutable reference entity. */
export interface ReferenceCommands<CreateInput, UpdateInput, ArchiveInput, Row> {
  create: Command<CreateInput, Row>
  update: Command<UpdateInput, Row>
  archive: Command<ArchiveInput, Row>
}

/** Restore of an archived row, checked like any write (D-371). */
export interface RestorableCommands<RestoreInput, Row> {
  restore: Command<RestoreInput, Row>
}

/** Reorder of a sortable entity; returns the rows in their new order. */
export interface SortableCommands<ReorderInput, Row> {
  reorder: Command<ReorderInput, Row[]>
}

export interface DataCommands {
  organizations: {
    /** Available to an `unlinked` session only (D-005). Returns the new `linked` session. */
    bootstrapOwner: Command<BootstrapOwnerInput, Session>
    update: Command<UpdateOrganizationInput, Organization>
  }
  accounts: {
    requestLink: Command<RequestAccountLinkInput, AccountLinkResult>
    cancelLinkRequest: Command<CancelAccountLinkRequestInput, AccountLinkRequest>
    reviewLink: Command<ReviewAccountLinkInput, AccountLinkRequest>
    /** Needs `accounts:approve` on the soldier; never the actor's own link (D-163). */
    revokeLink: Command<RevokeAccountLinkInput, SoldierAccount>
    updateMyPreferences: Command<UpdateMyPreferencesInput, SoldierPreferencesRecord>
  }
  unit_levels: ReferenceCommands<
    CreateUnitLevelInput,
    UpdateUnitLevelInput,
    ArchiveUnitLevelInput,
    UnitLevel
  > &
    RestorableCommands<RestoreUnitLevelInput, UnitLevel> &
    SortableCommands<ReorderUnitLevelsInput, UnitLevel>
  units: ReferenceCommands<CreateUnitInput, UpdateUnitInput, ArchiveUnitInput, Unit> &
    RestorableCommands<RestoreUnitInput, Unit> &
    SortableCommands<ReorderUnitsInput, Unit> & {
      move: Command<MoveUnitInput, Unit>
    }
  command_ranks: ReferenceCommands<
    CreateCommandRankInput,
    UpdateCommandRankInput,
    ArchiveCommandRankInput,
    CommandRank
  > &
    RestorableCommands<RestoreCommandRankInput, CommandRank>
  soldiers: ReferenceCommands<CreateSoldierInput, UpdateSoldierInput, ArchiveSoldierInput, Soldier> &
    RestorableCommands<RestoreSoldierInput, Soldier> & {
    updatePrivate: Command<UpdateSoldierPrivateInput, SoldierPrivate>
    setTags: Command<SetSoldierTagsInput, SoldierTag[]>
    /** Returns the closed and the opened membership rows. */
    changeMembership: Command<ChangeMembershipInput, UnitMembership[]>
  }
  seniority_overrides: {
    create: Command<CreateSeniorityOverrideInput, SeniorityOverride>
    revoke: Command<RevokeSeniorityOverrideInput, SeniorityOverride>
  }
  roles: ReferenceCommands<CreateRoleInput, UpdateRoleInput, ArchiveRoleInput, Role>
  rank_role_bindings: ReferenceCommands<
    CreateRankRoleBindingInput,
    UpdateRankRoleBindingInput,
    ArchiveRankRoleBindingInput,
    RankRoleBinding
  >
  access_grants: {
    grant: Command<GrantAccessInput, AccessGrant>
    revoke: Command<RevokeAccessInput, AccessGrant>
    /** `assignAccess`: a template to one soldier or to several, all or none (D-610). The grants they now hold by it. */
    assign: Command<AssignAccessInput, AccessGrant[]>
    /** Switches one grant off, kept, or on again (D-610). */
    setActive: Command<SetAccessActiveInput, AccessGrant>
  }
  tag_categories: ReferenceCommands<
    CreateTagCategoryInput,
    UpdateTagCategoryInput,
    ArchiveTagCategoryInput,
    TagCategory
  > &
    RestorableCommands<RestoreTagCategoryInput, TagCategory> &
    SortableCommands<ReorderTagCategoriesInput, TagCategory>
  tags: ReferenceCommands<CreateTagInput, UpdateTagInput, ArchiveTagInput, Tag> &
    RestorableCommands<RestoreTagInput, Tag> &
    SortableCommands<ReorderTagsInput, Tag>
  leave_type_groups: ReferenceCommands<
    CreateLeaveTypeGroupInput,
    UpdateLeaveTypeGroupInput,
    ArchiveLeaveTypeGroupInput,
    LeaveTypeGroup
  > &
    RestorableCommands<RestoreLeaveTypeGroupInput, LeaveTypeGroup> &
    SortableCommands<ReorderLeaveTypeGroupsInput, LeaveTypeGroup>
  leave_types: ReferenceCommands<
    CreateLeaveTypeInput,
    UpdateLeaveTypeInput,
    ArchiveLeaveTypeInput,
    LeaveType
  > &
    RestorableCommands<RestoreLeaveTypeInput, LeaveType> &
    SortableCommands<ReorderLeaveTypesInput, LeaveType>
  /** Leave commands evaluate affected availability rules (D-014, D-047). */
  leaves: {
    create: Command<CreateLeaveInput, Leave>
    createBatch: Command<CreateLeaveBatchInput, { batch: LeaveBatch; leaves: Leave[] }>
    /** `createLeaves`: several leaves of one soldier, all or none, no batch row (D-267, D-275). */
    createMany: Command<CreateLeavesInput, Leave[]>
    /** `createLeavesForSoldiers`: one request for one soldier or several, all or none, no batch row (D-544). */
    createForSoldiers: Command<CreateLeavesForSoldiersInput, Leave[]>
    duplicate: Command<DuplicateLeaveInput, Leave[]>
    /** The dates and the details in one command and one event (D-123). */
    update: Command<UpdateLeaveInput, Leave>
    transition: Command<TransitionLeaveInput, Leave>
    /** Other days for the actor's own approved leave, which stays as it is until they are answered (D-557). */
    askChange: Command<AskLeaveChangeInput, Leave>
    answerChange: Command<AnswerLeaveChangeInput, Leave>
  }
  leave_comments: {
    add: Command<AddLeaveCommentInput, LeaveComment>
    edit: Command<EditLeaveCommentInput, LeaveComment>
    archive: Command<ArchiveLeaveCommentInput, LeaveComment>
  }
  /** A message to the unit's people, sent by an administrator alone (D-576). */
  announcements: {
    send: Command<SendAnnouncementInput, Announcement>
    /** The signed-in soldier read it; said again, it is the same answer. */
    read: Command<AnnouncementRef, null>
    /** It comes to nobody who did not read it yet. */
    takeBack: Command<AnnouncementRef, Announcement>
  }
  /** The sync to the company's sheet, of an administrator alone (D-600). Each only says what is wanted; a run writes. */
  sheet: {
    /** `not_found` where the deploy offers no sheet. */
    link: Command<LinkSheetInput, SheetLink>
    match: Command<MatchSheetPersonInput, SheetPerson>
    setActive: Command<SetSheetActiveInput, SheetLink>
    overrule: Command<OverruleSheetInput, SheetPerson>
  }
  leave_notes: {
    /** By who declined the request, for themself (D-534); NULL once it is emptied. */
    save: Command<SaveLeaveNoteInput, LeaveNote | null>
  }
  deployments: ReferenceCommands<
    CreateDeploymentInput,
    UpdateDeploymentInput,
    ArchiveDeploymentInput,
    Deployment
  > & {
    setMembers: Command<SetDeploymentMembersInput, DeploymentMember[]>
    /** By its creator or `deployments:update` on its unit (D-258, D-221). */
    close: Command<CloseDeploymentInput, Deployment>
    reopen: Command<ReopenDeploymentInput, Deployment>
  }
  availability_rules: ReferenceCommands<
    CreateAvailabilityRuleInput,
    UpdateAvailabilityRuleInput,
    ArchiveAvailabilityRuleInput,
    AvailabilityRule
  > &
    RestorableCommands<RestoreAvailabilityRuleInput, AvailabilityRule>
  property_definitions: ReferenceCommands<
    CreatePropertyDefinitionInput,
    UpdatePropertyDefinitionInput,
    ArchivePropertyDefinitionInput,
    PropertyDefinition
  > &
    RestorableCommands<RestorePropertyDefinitionInput, PropertyDefinition> &
    SortableCommands<ReorderPropertyDefinitionsInput, PropertyDefinition>
  day_reports: {
    /** `day_reports:confirm` on the unit, on a day a live rotation over it runs (D-293). Confirming again moves the row. */
    confirm: Command<ConfirmDayReportInput, ReportConfirmation>
  }
  /** Phone notifications of the signed-in soldier's browser installs; a linked, active account only (D-351). */
  notifications: {
    /** Upsert by endpoint: a row stored for another soldier moves to the caller (a shared device changed hands). */
    subscribe: Command<SubscribePushInput, { subscribed: true }>
    /** Idempotent: a missing row is success; another soldier's endpoint answers `not_found` (D-046). */
    unsubscribe: Command<UnsubscribePushInput, { subscribed: false }>
  }
}

/** Import and export (resource `data_transfer`, D-022, D-050). */
export interface DataTransfer {
  importBatch: Command<ImportBatchInput, ImportReport>
  exportOrganization(): AsyncResult<OrganizationExport>
}

/** What `app` constructs and hands to `logic`. Local (IndexedDB) now, remote in phase 8. */
export interface DataAdapter {
  session: SessionService & SessionPermissions
  repositories: DataRepositories
  commands: DataCommands
  transfer: DataTransfer
  changes: ChangeFeed
}

/** Adapters receive who is signed in and what time it is; the actor is derived (D-008, D-083). */
export type DataAdapterFactory = (dependencies: {
  identity: IdentitySource
  time: TimeSource
}) => DataAdapter
