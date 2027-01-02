import type { AccessGrant, Permission, PermissionCheck, PolicyTarget, Result, Role, Soldier, SoldierId } from '@contracts'
import { FEATURE_IDS } from '@config'
import { useMemo } from 'react'
import { checkOf } from '../permissions/checks'
import { useCan, useCanAnswers } from '../permissions/hooks'
import { QUERY_KEYS } from '../queries/client'
import { useCommand } from '../queries/command'
import type { Loaded } from '../queries/loaded'
import { useSoldiers } from '../roster/hooks'
import { byName } from '../roster/roster'
import { usePorts } from '../runtime/context'
import { useCurrentOrganization } from '../session/hooks'
import { useTimezone } from '../session/today'
import { useFeature } from '../runtime/features'
import { useUnitLevels, useUnits } from '../units/hooks'
import { useGrantPermissionHints, useGrantRows, useRankBindings, useRolePermissions, useRoles, useSetBaselineRole } from './hooks'
import {
  accessTemplates,
  peopleAccess,
  reachChoices,
  toAssignInput,
  toNewTemplate,
  toTemplateUpdate,
  type AccessTemplate,
  type GiveDraft,
  type PersonAccess,
  type ReachChoice,
  type TemplateDraft,
} from './templates'

// The centre of permissions (D-611): what there is to show, what the actor may do there, and doing it.

const ORGANIZATION: PolicyTarget = { kind: 'organization' }
const VIEW_ROLES: Permission = { resource: 'roles', action: 'view' }
const CENTRE_CHECKS: readonly PermissionCheck[] = [checkOf(VIEW_ROLES, ORGANIZATION)]

/** Who sees the centre: whoever reads the templates. What they see of people is what they may read of their grants. */
export function useAccessCentre(): { readonly allowed: boolean; readonly known: boolean } {
  const shown = useFeature(FEATURE_IDS.accessCentre)
  const { can, known } = useCanAnswers(CENTRE_CHECKS)
  return { allowed: shown && CENTRE_CHECKS.every(can), known: !shown || CENTRE_CHECKS.every(known) }
}

export interface AccessView {
  readonly people: readonly PersonAccess[]
  readonly templates: readonly AccessTemplate[]
  readonly reaches: readonly ReachChoice[]
  readonly timezone: string
}

const NO_SOLDIERS: readonly Soldier[] = []

/** Everything the centre shows. What ends by itself leaves the lists at its time (D-169). */
export function useAccessView(): Loaded<AccessView> {
  const { time } = usePorts()
  const organization = useCurrentOrganization()
  const timezone = useTimezone()
  const soldiers = useSoldiers()
  const roles = useRoles()
  const permissions = useRolePermissions()
  const bindings = useRankBindings()
  const grants = useGrantRows(false)
  const units = useUnits()
  const levels = useUnitLevels()
  return useMemo((): Loaded<AccessView> => {
    const reads = [organization, soldiers, roles, permissions, bindings, grants, units, levels]
    const failed = reads.find((read) => read.status === 'failed')
    if (failed?.status === 'failed') return failed
    if (
      organization.status !== 'ready' || soldiers.status !== 'ready' || roles.status !== 'ready' || permissions.status !== 'ready' ||
      bindings.status !== 'ready' || grants.status !== 'ready' || units.status !== 'ready' || levels.status !== 'ready' || timezone === null
    ) {
      return { status: 'loading' }
    }
    const baseline = organization.value?.baseline_role_id ?? null
    const people = peopleAccess({
      soldiers: soldiers.value.toSorted(byName),
      roles: roles.value,
      // The rows move at each start and end, so what is over is out of them.
      grants: grants.value.filter((row) => row.state !== 'expired').map((row) => row.grant),
      bindings: bindings.value,
      baseline,
      now: time.now(),
    })
    return {
      status: 'ready',
      value: { people, templates: accessTemplates(roles.value, permissions.value, baseline, people), reaches: reachChoices(units.value, levels.value), timezone },
    }
  }, [organization, timezone, soldiers, roles, permissions, bindings, grants, units, levels, time])
}

/** What the actor may do with one person, and with whom they may do it at all. */
export function useGivers(): { readonly people: readonly Soldier[]; readonly giveTo: (soldierId: SoldierId) => boolean; readonly takeFrom: (grant: AccessGrant) => boolean } {
  const soldiers = useSoldiers()
  const all = soldiers.status === 'ready' ? soldiers.value : NO_SOLDIERS
  const { grantTo, revokeOf } = useGrantPermissionHints(all)
  const people = useMemo(() => all.filter((soldier) => grantTo(soldier.id)).toSorted(byName), [all, grantTo])
  return { people, giveTo: grantTo, takeFrom: revokeOf }
}

const MAKE: PermissionCheck = checkOf({ resource: 'roles', action: 'create' }, ORGANIZATION)
const CHANGE: PermissionCheck = checkOf({ resource: 'roles', action: 'update' }, ORGANIZATION)
const REMOVE: PermissionCheck = checkOf({ resource: 'roles', action: 'delete' }, ORGANIZATION)
const SET_DEFAULT: PermissionCheck = checkOf({ resource: 'organization', action: 'update' }, ORGANIZATION)
const TEMPLATE_CHECKS: readonly PermissionCheck[] = [MAKE, CHANGE, REMOVE, SET_DEFAULT]

export function useTemplateHints() {
  const can = useCan(TEMPLATE_CHECKS)
  return { create: can(MAKE), update: can(CHANGE), remove: can(REMOVE), setDefault: can(SET_DEFAULT) }
}

const TEMPLATE_KEYS = [QUERY_KEYS.roles, QUERY_KEYS.rolePermissions]

export function useTemplateCommands() {
  const { data } = usePorts()
  const { roles } = data.commands
  const organization = useCurrentOrganization()
  const baseline = useSetBaselineRole()
  const create = useCommand(TEMPLATE_KEYS, ({ name, like }: { name: string; like: AccessTemplate }) => roles.create(toNewTemplate(name, like)))
  const rename = useCommand(TEMPLATE_KEYS, ({ role, name }: { role: Role; name: string }) => roles.update({ id: role.id, expected_version: role.version, changes: { name: name.trim() } }))
  const save = useCommand(TEMPLATE_KEYS, async ({ template, before, draft }: { template: AccessTemplate; before: TemplateDraft; draft: TemplateDraft }) => {
    const input = toTemplateUpdate(template, before, draft)
    const unchanged: Result<Role> = { ok: true, value: template.role }
    return input === null ? unchanged : roles.update(input)
  })
  const remove = useCommand([...TEMPLATE_KEYS, QUERY_KEYS.accessGrants], (role: Role) => roles.archive({ id: role.id, expected_version: role.version }))
  return {
    create,
    rename,
    save,
    remove,
    /** NULL while the organization is not read: a default is set on what it holds now. */
    makeDefault: organization.status === 'ready' && organization.value !== null ? ((current) => (role: Role) => baseline.run({ organization: current, roleId: role.id }))(organization.value) : null,
  }
}

const GRANT_KEYS = [QUERY_KEYS.accessGrants]

export function useGiving() {
  const { data } = usePorts()
  const grants = data.commands.access_grants
  const give = useCommand(GRANT_KEYS, ({ draft, timezone }: { draft: GiveDraft; timezone: string }) => grants.assign(toAssignInput(draft, timezone)))
  const setActive = useCommand(GRANT_KEYS, ({ grant, active }: { grant: AccessGrant; active: boolean }) => grants.setActive({ id: grant.id, is_active: active }))
  const end = useCommand(GRANT_KEYS, (grant: AccessGrant) => grants.revoke({ id: grant.id }))
  return { give, setActive, end }
}
