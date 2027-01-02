import type {
  AuthIdentity,
  ChangeFeed,
  DataCommands,
  DataRepositories,
  DataTransfer,
  SessionPermissions,
  SessionService,
  SoldierId,
  TableName,
  TableRow,
} from '@contracts'

/** What the suite exercises in this slice. */
export interface ContractAdapter {
  readonly session: SessionService & SessionPermissions
  readonly repositories: Pick<
    DataRepositories,
    | 'organizations'
    | 'unit_levels'
    | 'units'
    | 'command_ranks'
    | 'soldiers'
    | 'soldier_private'
    | 'unit_memberships'
    | 'soldier_preferences'
    | 'account_link_requests'
    | 'tag_categories'
    | 'tags'
    | 'soldier_tags'
    | 'leave_type_groups'
    | 'leave_types'
    | 'leaves'
    | 'leave_events'
    | 'leave_comments'
    | 'leave_notes'
    | 'announcements'
    | 'sheet'
    | 'availability_rules'
    | 'soldier_accounts'
    | 'roles'
    | 'role_permissions'
    | 'rank_role_bindings'
    | 'access_grants'
    | 'property_definitions'
    | 'seniority_overrides'
    | 'leave_batches'
    | 'deployments'
    | 'deployment_members'
    | 'report_confirmations'
    | 'change_counters'
  >
  readonly commands: {
    readonly organizations: DataCommands['organizations']
    readonly accounts: DataCommands['accounts']
    readonly unit_levels: DataCommands['unit_levels']
    readonly units: DataCommands['units']
    readonly command_ranks: DataCommands['command_ranks']
    readonly soldiers: DataCommands['soldiers']
    readonly tag_categories: DataCommands['tag_categories']
    readonly tags: DataCommands['tags']
    readonly leave_type_groups: DataCommands['leave_type_groups']
    readonly leave_types: DataCommands['leave_types']
    readonly leaves: Pick<DataCommands['leaves'], 'create' | 'createBatch' | 'createMany' | 'createForSoldiers' | 'duplicate' | 'update' | 'transition' | 'askChange' | 'answerChange'>
    readonly leave_comments: DataCommands['leave_comments']
    readonly leave_notes: DataCommands['leave_notes']
    readonly announcements: DataCommands['announcements']
    readonly sheet: DataCommands['sheet']
    readonly availability_rules: DataCommands['availability_rules']
    readonly roles: DataCommands['roles']
    readonly rank_role_bindings: DataCommands['rank_role_bindings']
    readonly access_grants: DataCommands['access_grants']
    readonly property_definitions: DataCommands['property_definitions']
    readonly seniority_overrides: DataCommands['seniority_overrides']
    readonly deployments: DataCommands['deployments']
    readonly day_reports: DataCommands['day_reports']
    readonly notifications: DataCommands['notifications']
  }
  readonly transfer: DataTransfer
  readonly changes: ChangeFeed
}

/** Whether the deploy the harness stands for offers looking at the app as another soldier (D-507). */
export interface HarnessOptions {
  readonly offersViewAs: boolean
  /** The company's sheet the deploy offers (D-600); none unless given. */
  readonly sheetId?: string
}

/** One adapter on an empty store, and direct access to that store. */
export interface ContractHarness {
  readonly adapter: ContractAdapter
  /** Who is signed in from now on. */
  signIn(identity: AuthIdentity | null): void
  /** Whom the signed-in identity asks to look as from now on (D-507); heard only by a harness that offers it. */
  viewAs(soldierId: SoldierId | null): void
  /** Writes rows directly, skipping the commands, for states no screen creates yet. */
  seed<T extends TableName>(table: T, rows: readonly TableRow<T>[]): Promise<void>
  /** Reads a table directly, to prove what a refused command did not write. */
  rows<T extends TableName>(table: T): Promise<TableRow<T>[]>
  dispose(): Promise<void>
}
