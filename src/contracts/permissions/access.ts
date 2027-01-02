import type { PERMISSION_ACTIONS_BY_RESOURCE, PermissionResource } from './index'

// What a template of permissions is made of (D-611): a few areas of the app, and one scale for all of them. Each step of an
// area holds the ones before it. Together with the background, the areas hold every pair there is, each pair once.

/** Permission pairs by resource, each action one its resource allows (D-040). */
export type PairsByResource = {
  readonly [Resource in PermissionResource]?: readonly (typeof PERMISSION_ACTIONS_BY_RESOURCE)[Resource][number][]
}

/** The scale, lowest first. */
export const ACCESS_STEPS = ['none', 'view', 'edit', 'approve'] as const
export type AccessStep = (typeof ACCESS_STEPS)[number]

/** The areas, as the screens list them. */
export const ACCESS_AREAS = ['requests', 'people', 'joins', 'setup', 'access'] as const
export type AccessArea = (typeof ACCESS_AREAS)[number]

const MANAGE = ['create', 'update', 'delete'] as const

/** What each step adds to the ones before it. An area leaves out a step that it has nothing for. */
export const ACCESS_PAIRS: Readonly<Record<AccessArea, Readonly<Partial<Record<Exclude<AccessStep, 'none'>, PairsByResource>>>>> = {
  requests: {
    // Who sees requests sees who of their own unit is present today, by name (D-478).
    view: { leaves: ['view'], leave_comments: ['view'], presence: ['view'] },
    // Asking, also for others, taking back what still waits (D-555) and asking for other days (D-557).
    edit: { leaves: ['create'], leave_comments: ['create'] },
    // What was approved changes or is cancelled only by who may approve it.
    approve: { leaves: ['approve', 'update', 'delete', 'duplicate', 'export'], internal_comments: ['view', 'create'], day_reports: ['confirm'] },
  },
  people: {
    view: { soldiers: ['view'], soldier_private: ['view'], memberships: ['view'] },
    edit: { soldiers: MANAGE, soldier_private: ['update'], memberships: ['update'] },
  },
  joins: {
    view: { accounts: ['view'] },
    approve: { accounts: ['approve'] },
  },
  // Whoever only reads the definitions has no screen of them (D-502), so there is no step for it.
  setup: {
    edit: {
      organization: ['update'],
      unit_levels: MANAGE,
      units: MANAGE,
      command_ranks: MANAGE,
      tags: MANAGE,
      leave_types: MANAGE,
      deployments: MANAGE,
      availability_rules: MANAGE,
      properties: MANAGE,
    },
  },
  access: {
    view: { roles: ['view'], access_grants: ['view'], seniority_overrides: ['view'] },
    edit: { roles: MANAGE, access_grants: ['create', 'delete'], seniority_overrides: ['create', 'delete'], data_transfer: ['export', 'import'] },
  },
}

/** What every template reads for the app to work at all: names of units, ranks, tags and kinds of leave. It has no row. */
export const ACCESS_BACKGROUND: PairsByResource = {
  organization: ['view'],
  unit_levels: ['view'],
  units: ['view'],
  command_ranks: ['view'],
  tags: ['view'],
  leave_types: ['view'],
  deployments: ['view'],
  availability_rules: ['view'],
  properties: ['view'],
}
