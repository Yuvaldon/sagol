import { FEATURE_IDS } from '@config'
import type { PermissionCheck } from '@contracts'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { unwrap } from '../queries/results'
import { usePorts } from '../runtime/context'
import { useFeature } from '../runtime/features'
import { useToday } from '../session/today'

// "Can I?" for gated controls (D-085, D-091). The adapter answers, because it alone sees the whole
// policy. A pending or failed answer counts as "no", so a control stays hidden. It is a hint: the
// command decides again.

export type CanAnswer = (check: PermissionCheck) => boolean

const keyOf = (check: PermissionCheck) => JSON.stringify(check)

export interface CanAnswers {
  readonly can: CanAnswer
  /** Whether the adapter has answered this check, or failed to. Until then `can` says "no" without knowing. */
  readonly known: CanAnswer
}

export function useCan(checks: readonly PermissionCheck[]): CanAnswer {
  return useCanAnswers(checks).can
}

/** The hints, and which of them have an answer yet: a state may wait for one, a control never does (D-122). */
export function useCanAnswers(checks: readonly PermissionCheck[]): CanAnswers {
  const { data } = usePorts()
  // Policy reads today (D-053), so a new day asks again (D-107).
  const today = useToday()
  const query = useQuery({
    queryKey: [...QUERY_KEYS.can, today, checks],
    queryFn: async () => {
      const answers = await unwrap(data.session.can(checks))
      return Object.fromEntries(checks.map((check, index) => [keyOf(check), answers[index] === true]))
    },
    enabled: checks.length > 0,
    // Answers are keyed by check, so a list that grows keeps the answers it already has.
    placeholderData: keepPreviousData,
  })
  const failed = query.isError
  const answers = failed ? undefined : query.data
  const can = useCallback<CanAnswer>((check) => answers?.[keyOf(check)] === true, [answers])
  const known = useCallback<CanAnswer>((check) => failed || answers?.[keyOf(check)] !== undefined, [answers, failed])
  return useMemo(() => ({ can, known }), [can, known])
}

/** Which modules the signed-in soldier may open (D-053). */
const MODULE_CHECKS = {
  units: { permission: { resource: 'units', action: 'view' }, target: { kind: 'organization' } },
  unitLevels: { permission: { resource: 'unit_levels', action: 'view' }, target: { kind: 'organization' } },
  soldiers: { permission: { resource: 'soldiers', action: 'view' }, target: { kind: 'organization' } },
  commandRanks: { permission: { resource: 'command_ranks', action: 'view' }, target: { kind: 'organization' } },
  leaveTypes: { permission: { resource: 'leave_types', action: 'view' }, target: { kind: 'organization' } },
  tags: { permission: { resource: 'tags', action: 'view' }, target: { kind: 'organization' } },
  properties: { permission: { resource: 'properties', action: 'view' }, target: { kind: 'organization' } },
  /** A global rule is organization data, so any scope of `view` opens the module (D-053, D-140). */
  rules: { permission: { resource: 'availability_rules', action: 'view' }, target: { kind: 'organization' } },
  /** Roles and their bindings are organization data (D-028, D-165). */
  roles: { permission: { resource: 'roles', action: 'view' }, target: { kind: 'organization' } },
  /** A deployment is a target of its unit; any scope of `view` opens the module (D-179). */
  deployments: { permission: { resource: 'deployments', action: 'view' }, target: { kind: 'organization' } },
  /** The dashboard is a commander's: a unit scope of leaves `view` opens it, and its rows are what that scope reads (D-349, D-362). */
  dashboard: { permission: { resource: 'leaves', action: 'view' }, target: { kind: 'some_unit' } },
} as const satisfies Record<string, PermissionCheck>

type ModuleChecks = Readonly<Record<keyof typeof MODULE_CHECKS, PermissionCheck>>

/**
 * Where the definitions are out of sight for who only reads them (D-502), a definition opens for who may add one, so
 * whoever manages keeps the way to it.
 */
const MANAGED_CHECKS: ModuleChecks = {
  ...MODULE_CHECKS,
  units: { permission: { resource: 'units', action: 'create' }, target: { kind: 'organization' } },
  unitLevels: { permission: { resource: 'unit_levels', action: 'create' }, target: { kind: 'organization' } },
  commandRanks: { permission: { resource: 'command_ranks', action: 'create' }, target: { kind: 'organization' } },
  leaveTypes: { permission: { resource: 'leave_types', action: 'create' }, target: { kind: 'organization' } },
  tags: { permission: { resource: 'tags', action: 'create' }, target: { kind: 'organization' } },
  rules: { permission: { resource: 'availability_rules', action: 'create' }, target: { kind: 'organization' } },
  roles: { permission: { resource: 'roles', action: 'create' }, target: { kind: 'organization' } },
  deployments: { permission: { resource: 'deployments', action: 'create' }, target: { kind: 'organization' } },
}

const MODULE_CHECK_LIST: readonly PermissionCheck[] = Object.values(MODULE_CHECKS)
const MANAGED_CHECK_LIST: readonly PermissionCheck[] = Object.values(MANAGED_CHECKS)

/** The questions behind the modules, as this deploy asks them: who waits for their answers asks the same list. */
export function useModuleCheckList(): readonly PermissionCheck[] {
  return useFeature(FEATURE_IDS.readOnlyDefinitions) ? MODULE_CHECK_LIST : MANAGED_CHECK_LIST
}

export function useModuleAccess() {
  const readers = useFeature(FEATURE_IDS.readOnlyDefinitions)
  const list = useModuleCheckList()
  const checks: ModuleChecks = list === MODULE_CHECK_LIST ? MODULE_CHECKS : MANAGED_CHECKS
  const dashboard = useFeature(FEATURE_IDS.dashboard)
  const properties = useFeature(FEATURE_IDS.properties)
  const tagCategories = useFeature(FEATURE_IDS.tagCategories)
  const { can, known } = useCanAnswers(list)
  return {
    /** Whether every answer is in: until then a module reads as closed, and nothing is put right for it (D-487). */
    known: list.every(known),
    units: can(checks.units),
    unitLevels: can(checks.unitLevels),
    // In the pilot the soldiers are a commander's: who reads the leaves of a unit (D-362), not who reads only themself.
    soldiers: can(checks.soldiers) && (readers || can(checks.dashboard)),
    commandRanks: can(checks.commandRanks),
    leaveTypes: can(checks.leaveTypes),
    tags: can(checks.tags),
    tagCategories: tagCategories && can(checks.tags),
    properties: properties && can(checks.properties),
    rules: can(checks.rules),
    roles: can(checks.roles),
    deployments: can(checks.deployments),
    dashboard: dashboard && can(checks.dashboard),
  }
}
