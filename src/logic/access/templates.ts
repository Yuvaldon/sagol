import {
  ACCESS_AREAS,
  AssignAccessInput,
  AccessGrantId,
  CreateRoleInput,
  Permission,
  RoleId,
  type AccessArea,
  type AccessGrant,
  type AccessStep,
  type CalendarDate,
  type RankRoleBinding,
  type Role,
  type RolePermission,
  type Soldier,
  type SoldierId,
  type Timestamp,
  type Unit,
  type UnitLevel,
  type UnitLevelId,
  type UpdateRoleInput,
} from '@contracts'
import { accessSteps, addDays, heldTemplates, levelsOf, startOfDay, withLevels, type AccessLevels, type HeldTemplate } from '@domain'
import { grantDaysOf } from './forms'

// Templates of permissions as the screens read and write them (D-611): the templates, over whom each is, who holds what, and what
// giving one would take the place of. Pure.

// ------------------------------------------------------------------ over whom

/** One answer to "על מי". `name` is a unit level's own; NULL where the words are the app's. */
export interface ReachChoice {
  readonly key: string
  readonly reach: 'self' | 'level' | 'organization'
  readonly level: UnitLevelId | null
  readonly name: string | null
}

const SELF: ReachChoice = { key: 'self', reach: 'self', level: null, name: null }

/**
 * From the holder alone up to everyone: between them the levels that units stand at, the lowest first. Everyone is called by
 * the level of the one unit all the others are under, where it has one, so that level is not offered twice.
 */
export function reachChoices(units: readonly Unit[], levels: readonly UnitLevel[]): readonly ReachChoice[] {
  const live = units.filter((unit) => unit.archived_at === null)
  const top = live.find((unit) => unit.parent_id === null)
  const used = new Set(live.flatMap((unit) => (unit === top || unit.unit_level_id === null ? [] : [unit.unit_level_id])))
  const between = levels
    .filter((level) => used.has(level.id) && level.id !== top?.unit_level_id)
    .toSorted((a, b) => b.sort_order - a.sort_order)
    .map((level): ReachChoice => ({ key: level.id, reach: 'level', level: level.id, name: level.name }))
  return [SELF, ...between, { key: 'organization', reach: 'organization', level: null, name: levels.find((level) => level.id === top?.unit_level_id)?.name ?? null }]
}

/** What a role says now; NULL: nothing yet. A level no unit stands at any more is still named. */
export function reachOf(role: Pick<Role, 'reach' | 'reach_level_id'>, choices: readonly ReachChoice[], levels: readonly UnitLevel[]): ReachChoice | null {
  if (role.reach === null) return null
  const key = role.reach === 'level' ? role.reach_level_id : role.reach
  const level = levels.find((one) => one.id === role.reach_level_id)
  return choices.find((choice) => choice.key === key) ?? (level === undefined ? null : { key: level.id, reach: 'level', level: level.id, name: level.name })
}

// ------------------------------------------------------------------ templates

export interface AccessTemplate {
  readonly role: Role
  readonly pairs: readonly Permission[]
  readonly levels: AccessLevels
  /** What everyone has who was given nothing else. */
  readonly isDefault: boolean
  /** Who holds it now, switched off included. */
  readonly holders: readonly SoldierId[]
}

const REACH_ORDER: Readonly<Record<NonNullable<Role['reach']> | 'none', number>> = { self: 0, none: 1, level: 2, organization: 3 }

export interface PersonAccess {
  readonly soldier: Soldier
  readonly held: readonly HeldTemplate[]
}

export interface AccessFacts {
  readonly soldiers: readonly Soldier[]
  readonly roles: readonly Role[]
  readonly permissions: readonly RolePermission[]
  readonly grants: readonly AccessGrant[]
  readonly bindings: readonly RankRoleBinding[]
  readonly baseline: RoleId | null
  readonly now: Timestamp
}

/** What every soldier holds, in the order they came. */
export function peopleAccess({ soldiers, roles, grants, bindings, baseline, now }: Omit<AccessFacts, 'permissions'>): readonly PersonAccess[] {
  // A template that was deleted gives nothing: whoever held it has what they would have had without it.
  const live = new Set(roles.filter((role) => role.archived_at === null).map((role) => role.id))
  const facts = {
    grants: grants.filter((grant) => live.has(grant.role_id)),
    bindings: bindings.filter((binding) => live.has(binding.role_id)),
    baseline: baseline !== null && live.has(baseline) ? baseline : null,
    now,
  }
  return soldiers.map((soldier) => ({ soldier, held: heldTemplates(soldier, facts) }))
}

/** The templates there are, from the one that reaches least to the one that reaches most, the default first. */
export function accessTemplates(roles: readonly Role[], permissions: readonly RolePermission[], baseline: RoleId | null, people: readonly PersonAccess[]): readonly AccessTemplate[] {
  return roles
    .filter((role) => role.archived_at === null)
    .map((role): AccessTemplate => {
      const pairs = permissions.filter((row) => row.role_id === role.id).map((row) => Permission.parse({ resource: row.resource, action: row.action }))
      return {
        role,
        pairs,
        levels: levelsOf(pairs),
        isDefault: role.id === baseline,
        holders: people.filter((person) => person.held.some((one) => one.role_id === role.id)).map((person) => person.soldier.id),
      }
    })
    .toSorted(
      (a, b) =>
        Number(b.isDefault) - Number(a.isDefault) ||
        REACH_ORDER[a.role.reach ?? 'none'] - REACH_ORDER[b.role.reach ?? 'none'] ||
        a.pairs.length - b.pairs.length ||
        a.role.name.localeCompare(b.role.name),
    )
}

/** Whether a person is among those who were given something: more than the default, or than what covers only themself. */
export function holdsMore(person: PersonAccess, templates: readonly AccessTemplate[]): boolean {
  return person.held.some((one) => {
    const template = templates.find((candidate) => candidate.role.id === one.role_id)
    return template !== undefined && !template.isDefault && (one.grant !== null || template.role.reach !== 'self')
  })
}

/**
 * What one line says of a person: what counts now, without what everyone has where there is more than it; or, where all they were given
 * is switched off, that, and that it is off.
 */
export function saidOf(person: PersonAccess, templates: readonly AccessTemplate[]): { readonly held: readonly HeldTemplate[]; readonly on: boolean } {
  const everyone = new Set(templates.filter((template) => template.isDefault || template.role.reach === 'self').map((template) => template.role.id))
  const more = person.held.filter((one) => !everyone.has(one.role_id))
  const said = more.length === 0 ? person.held : more
  const on = said.filter(isOn)
  return on.length === 0 ? { held: said, on: false } : { held: on, on: true }
}

/** Whether what a person holds counts now: a grant that is switched off does not. */
export const isOn = (one: HeldTemplate): boolean => one.grant === null || one.grant.paused_at === null

/** The last day of what is held until a day; NULL: it has no end. */
export function untilOf(one: HeldTemplate, timezone: string): CalendarDate | null {
  return one.grant === null ? null : grantDaysOf(one.grant, timezone).to
}

// --------------------------------------------------------------- writing one

/** A template while it is changed: over whom, and the step of each area. */
export interface TemplateDraft {
  readonly reach: ReachChoice | null
  readonly levels: AccessLevels
}

export function sameDraft(a: TemplateDraft, b: TemplateDraft): boolean {
  return a.reach?.key === b.reach?.key && ACCESS_AREAS.every((area) => a.levels[area] === b.levels[area])
}

export function toTemplateUpdate(template: AccessTemplate, before: TemplateDraft, draft: TemplateDraft): UpdateRoleInput | null {
  if (sameDraft(before, draft)) return null
  const moved = ACCESS_AREAS.some((area) => before.levels[area] !== draft.levels[area])
  return {
    id: template.role.id,
    expected_version: template.role.version,
    changes: {
      ...(draft.reach === null || draft.reach.key === before.reach?.key ? {} : { reach: draft.reach.reach, reach_level_id: draft.reach.level }),
      ...(moved ? { permissions: withLevels(template.pairs, draft.levels) } : {}),
    },
  }
}

/** A new template is a name on top of one that exists. */
export function toNewTemplate(name: string, like: AccessTemplate): CreateRoleInput {
  return CreateRoleInput.parse({
    id: crypto.randomUUID(),
    name: name.trim(),
    description: null,
    color_key: null,
    reach: like.role.reach,
    reach_level_id: like.role.reach_level_id,
    permissions: [...like.pairs],
  })
}

// --------------------------------------------------------------------- giving

export interface GiveDraft {
  readonly who: readonly SoldierId[]
  readonly role: RoleId | null
  readonly dated: boolean
  readonly until: CalendarDate | null
  /** The grant it is a change of, which it takes the place of. */
  readonly changes: AccessGrant | null
}

export const NEW_GIVE: GiveDraft = { who: [], role: null, dated: false, until: null, changes: null }

/** What stands for good: every grant with no end, or what comes by rank or by default. */
const standing = (person: PersonAccess) => person.held.filter((one) => one.grant === null || one.grant.valid_to === null)

export interface Replaced {
  /** What it takes the place of, or is added to, each once. */
  readonly roles: readonly RoleId[]
  /** Whose it is, where not everyone chosen has it; NULL: everyone. */
  readonly who: readonly SoldierId[] | null
}

/** What a draft takes the place of, or what it is added to where it has an end. */
export function replacedBy(draft: GiveDraft, people: readonly PersonAccess[]): Replaced | null {
  if (draft.role === null) return null
  const chosen = people.filter((person) => draft.who.includes(person.soldier.id))
  const held = chosen.map((person) => ({ id: person.soldier.id, roles: standing(person).map((one) => one.role_id).filter((role) => role !== draft.role) })).filter((one) => one.roles.length > 0)
  const roles = [...new Set(held.flatMap((one) => one.roles))]
  if (roles.length === 0) return null
  return { roles, who: roles.length === 1 && held.length < chosen.length ? held.map((one) => one.id) : null }
}

/** Whether a draft says all it has to, and would change something. */
export function givable(draft: GiveDraft, people: readonly PersonAccess[], timezone: string): boolean {
  if (draft.who.length === 0 || draft.role === null || (draft.dated && draft.until === null)) return false
  return people
    .filter((person) => draft.who.includes(person.soldier.id))
    .some((person) => {
      const same = person.held.filter((one) => one.role_id === draft.role && one.grant !== null)
      if (draft.dated) return !same.some((one) => untilOf(one, timezone) === draft.until && one.grant?.id === (draft.changes?.id ?? one.grant?.id))
      // For good: it is theirs already when it is all that stands, by whatever way, and nothing with an end turns into it.
      const [only, ...others] = standing(person)
      return !(only?.role_id === draft.role && isOn(only) && others.length === 0 && draft.changes?.valid_to == null)
    })
}

export function toAssignInput(draft: GiveDraft, timezone: string): AssignAccessInput {
  return AssignAccessInput.parse({
    role_id: draft.role,
    valid_to: draft.dated && draft.until !== null ? startOfDay(addDays(draft.until, 1), timezone) : null,
    grants: draft.who.map((grantee_soldier_id) => ({ id: AccessGrantId.parse(crypto.randomUUID()), grantee_soldier_id })),
    // A fixed one takes the place of every other by itself; one with an end is named.
    replaces: draft.changes !== null && draft.changes.valid_to !== null ? [draft.changes.id] : [],
  })
}

/** The steps one may choose for an area, in their order. */
export function stepChoices(area: AccessArea): readonly AccessStep[] {
  return accessSteps(area)
}
