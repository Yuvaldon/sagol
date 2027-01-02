import { AccessGrant, AccessGrantId, CalendarDate, CommandRankId, Permission, RankRoleBinding, Role, RoleId, RolePermission, Soldier, SoldierId, Timestamp, Unit, UnitLevel, UnitLevelId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { NEW_GIVE, accessTemplates, givable, holdsMore, peopleAccess, reachChoices, reachOf, replacedBy, saidOf, sameDraft, toAssignInput, toTemplateUpdate, type GiveDraft, type TemplateDraft } from './templates'

// Invented people, tests only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ORG = uuid(1)
const AT = '2026-11-01T00:00:00Z'
const NOW = Timestamp.parse('2026-11-05T10:00:00Z')
const ZONE = 'Asia/Jerusalem'
const stamped = { organization_id: ORG, created_at: AT, created_by: null, updated_at: AT, updated_by: null, version: 1 }
const LEVEL = { company: UnitLevelId.parse(uuid(11)), platoon: UnitLevelId.parse(uuid(12)), squad: UnitLevelId.parse(uuid(13)) }
const ROLE = { soldier: RoleId.parse(uuid(21)), platoon: RoleId.parse(uuid(22)), all: RoleId.parse(uuid(23)), gone: RoleId.parse(uuid(24)) }
const RANK = CommandRankId.parse(uuid(31))
const WHO = { dana: SoldierId.parse(uuid(41)), noam: SoldierId.parse(uuid(42)), omer: SoldierId.parse(uuid(43)) }

const level = (id: UnitLevelId, name: string, sort_order: number) => UnitLevel.parse({ ...stamped, id, name, sort_order, archived_at: null, archived_by: null })
const LEVELS = [level(LEVEL.company, 'פלוגה', 2), level(LEVEL.platoon, 'מחלקה', 3), level(LEVEL.squad, 'כיתה', 4)]
const unit = (n: number, parent: number | null, unit_level_id: UnitLevelId | null) =>
  Unit.parse({ ...stamped, id: uuid(n), parent_id: parent === null ? null : uuid(parent), unit_level_id, name: 'יחידה', short_name: null, code: null, kind: 'standing', valid_from: null, valid_to: null, properties: {}, color_key: null, sort_order: 0, archived_at: null, archived_by: null })

const role = (id: RoleId, name: string, reach: Role['reach'], fields: Partial<Role> = {}) =>
  Role.parse({ ...stamped, id, name, description: null, color_key: null, reach, reach_level_id: reach === 'level' ? LEVEL.platoon : null, archived_at: null, archived_by: null, ...fields })
const ROLES = [role(ROLE.all, 'מ״פ', 'organization'), role(ROLE.platoon, 'מ״מ', 'level'), role(ROLE.soldier, 'חייל', 'self'), role(ROLE.gone, 'ישנה', 'organization', { archived_at: NOW })]

const soldier = (id: SoldierId, first_name: string, rank: CommandRankId | null = null) =>
  Soldier.parse({ ...stamped, id, first_name, last_name: 'לוי', nickname: null, command_rank_id: rank, status: 'active', properties: {}, archived_at: null, archived_by: null })
const grant = (n: number, grantee: SoldierId, role_id: RoleId, fields: Partial<AccessGrant> = {}) =>
  AccessGrant.parse({
    ...stamped, id: uuid(50 + n), grantee_soldier_id: grantee, role_id, anchor_type: 'role', anchor_steps: null, anchor_unit_id: null, anchor_level_id: null, anchor_soldier_id: null, include_descendants: false,
    subject_rank_constraint: 'any', valid_from: AT, valid_to: null, revoked_at: null, revoked_by: null, paused_at: null, paused_by: null, reason: null, granted_by: null, granted_at: AT, ...fields,
  })
const people = (grants: readonly AccessGrant[], bindings: readonly RankRoleBinding[] = []) =>
  peopleAccess({ soldiers: [soldier(WHO.dana, 'דנה'), soldier(WHO.noam, 'נועם', RANK), soldier(WHO.omer, 'עומר')], roles: ROLES, grants, bindings, baseline: ROLE.soldier, now: NOW })
const templates = (held: ReturnType<typeof people>, permissions: readonly RolePermission[] = []) => accessTemplates(ROLES, permissions, ROLE.soldier, held)

describe('over whom a template is', () => {
  const tree = [unit(61, null, LEVEL.company), unit(62, 61, LEVEL.platoon), unit(63, 62, LEVEL.squad)]

  it('goes from the holder up, by the levels units stand at, and calls everyone by the top unit’s own level', () => {
    expect(reachChoices(tree, LEVELS).map(({ reach, name }) => [reach, name])).toEqual([['self', null], ['level', 'כיתה'], ['level', 'מחלקה'], ['organization', 'פלוגה']])
  })

  it('leaves out a level nobody stands at, and has no name for everyone where the top unit has no level', () => {
    expect(reachChoices([unit(61, null, null), unit(62, 61, LEVEL.platoon)], LEVELS).map(({ reach, name }) => [reach, name])).toEqual([['self', null], ['level', 'מחלקה'], ['organization', null]])
  })

  it('still names the level a role says once no unit stands at it', () => {
    const choices = reachChoices([unit(61, null, null)], LEVELS)
    expect(reachOf({ reach: 'level', reach_level_id: LEVEL.squad }, choices, LEVELS)?.name).toBe('כיתה')
    expect(reachOf({ reach: null, reach_level_id: null }, choices, LEVELS)).toBeNull()
  })
})

describe('the templates and who holds them', () => {
  it('lists the default first, then from the one that reaches least, without the deleted', () => {
    expect(templates(people([])).map(({ role: one, isDefault }) => [one.name, isDefault])).toEqual([['חייל', true], ['מ״מ', false], ['מ״פ', false]])
  })

  it('gives back the default to who held a deleted one', () => {
    const [dana] = people([grant(1, WHO.dana, ROLE.gone)])
    expect(dana?.held.map((one) => one.source)).toEqual(['default'])
  })

  it('counts who was given something, switched off too, and who has it by rank', () => {
    const byRank = RankRoleBinding.parse({
      ...stamped, id: uuid(71), command_rank_id: RANK, role_id: ROLE.platoon, anchor_type: 'home_unit', anchor_steps: null, anchor_unit_id: null, anchor_level_id: null, anchor_soldier_id: null, include_descendants: true,
      subject_rank_constraint: 'junior', archived_at: null, archived_by: null,
    })
    const all = people([grant(1, WHO.dana, ROLE.platoon, { paused_at: NOW })], [byRank])
    expect(all.filter((person) => holdsMore(person, templates(all))).map((person) => person.soldier.first_name)).toEqual(['דנה', 'נועם'])
    expect(templates(all).find((one) => one.role.id === ROLE.platoon)?.holders).toEqual([WHO.dana, WHO.noam])
  })
})

describe('what one line says of a person', () => {
  const said = (grants: readonly AccessGrant[]) => {
    const all = people(grants)
    const [dana] = all
    if (dana === undefined) throw new Error('nobody')
    const { held, on } = saidOf(dana, templates(all))
    return [held.map((one) => ROLES.find((candidate) => candidate.id === one.role_id)?.name), on]
  }
  const until = Timestamp.parse('2026-11-20T00:00:00Z')

  it('names what counts, and leaves out what everyone has where there is more', () => {
    expect(said([])).toEqual([['חייל'], true])
    expect(said([grant(1, WHO.dana, ROLE.platoon), grant(2, WHO.dana, ROLE.all, { valid_to: until })])).toEqual([['מ״מ', 'מ״פ'], true])
    expect(said([grant(1, WHO.dana, ROLE.soldier), grant(2, WHO.dana, ROLE.all, { valid_to: until })])).toEqual([['מ״פ'], true])
  })

  it('says off only when nothing that was given counts', () => {
    expect(said([grant(1, WHO.dana, ROLE.platoon, { paused_at: NOW })])).toEqual([['מ״מ'], false])
    expect(said([grant(1, WHO.dana, ROLE.platoon, { paused_at: NOW }), grant(2, WHO.dana, ROLE.all, { valid_to: until })])).toEqual([['מ״פ'], true])
  })
})

describe('changing a template', () => {
  const pairs = ['leaves:view', 'leaves:create'].map((pair) => RolePermission.parse({ ...stamped, role_id: ROLE.soldier, resource: pair.split(':')[0], action: pair.split(':')[1] }))
  const [template] = templates(people([]), pairs)
  if (template === undefined) throw new Error('no template')
  const before: TemplateDraft = { reach: { key: 'self', reach: 'self', level: null, name: null }, levels: template.levels }

  it('sends only what moved, and nothing where nothing did', () => {
    expect(toTemplateUpdate(template, before, { ...before })).toBeNull()
    const reached = { ...before, reach: { key: 'organization', reach: 'organization', level: null, name: null } } as const
    expect(toTemplateUpdate(template, before, reached)?.changes).toEqual({ reach: 'organization', reach_level_id: null })
    const moved = { ...before, levels: { ...before.levels, requests: 'approve' } } as const
    expect(sameDraft(before, moved)).toBe(false)
    const changes = toTemplateUpdate(template, before, moved)?.changes
    expect(Object.keys(changes ?? {})).toEqual(['permissions'])
    expect(changes?.permissions).toContainEqual(Permission.parse({ resource: 'leaves', action: 'approve' }))
  })
})

describe('giving one', () => {
  const draft = (fields: Partial<GiveDraft>): GiveDraft => ({ ...NEW_GIVE, who: [WHO.dana], role: ROLE.platoon, ...fields })
  const friday = CalendarDate.parse('2026-11-13')

  it('says what it takes the place of, and by name where not everyone chosen has the same', () => {
    expect(replacedBy(draft({}), people([]))).toEqual({ roles: [ROLE.soldier], who: null })
    expect(replacedBy(draft({ role: ROLE.soldier, who: [WHO.dana, WHO.omer] }), people([grant(1, WHO.dana, ROLE.all)]))).toEqual({ roles: [ROLE.all], who: [WHO.dana] })
    expect(replacedBy(draft({ role: ROLE.soldier }), people([]))).toBeNull()
  })

  it('counts only what stands for good: one with an end is not replaced', () => {
    expect(replacedBy(draft({ role: ROLE.all }), people([grant(1, WHO.dana, ROLE.platoon), grant(2, WHO.dana, ROLE.soldier, { valid_to: Timestamp.parse('2026-11-20T00:00:00Z') })]))).toEqual({ roles: [ROLE.platoon], who: null })
  })

  it('waits for who, what and, with an end, until when, and refuses what is already so', () => {
    const none = people([])
    expect(givable(draft({}), none, ZONE)).toBe(true)
    expect(givable(draft({ role: ROLE.soldier }), none, ZONE)).toBe(false)
    expect(givable(draft({ who: [] }), none, ZONE)).toBe(false)
    expect(givable(draft({ role: null }), none, ZONE)).toBe(false)
    expect(givable(draft({ dated: true }), none, ZONE)).toBe(false)
    expect(givable(draft({ dated: true, until: friday }), none, ZONE)).toBe(true)
    expect(givable(draft({}), people([grant(1, WHO.dana, ROLE.platoon)]), ZONE)).toBe(false)
    expect(givable(draft({ who: [WHO.dana, WHO.omer] }), people([grant(1, WHO.dana, ROLE.platoon)]), ZONE)).toBe(true)
    expect(givable(draft({}), people([grant(1, WHO.dana, ROLE.platoon, { paused_at: NOW })]), ZONE)).toBe(true)
  })

  it('is over at the end of its last day, in the unit’s own time, and one with an end is replaced by name', () => {
    const dated = grant(1, WHO.dana, ROLE.platoon, { valid_to: Timestamp.parse('2026-11-08T22:00:00Z') })
    const input = toAssignInput(draft({ dated: true, until: friday, changes: dated }), ZONE)
    expect(input).toMatchObject({ role_id: ROLE.platoon, valid_to: Timestamp.parse('2026-11-13T22:00:00.000Z'), replaces: [dated.id] })
    expect(input.grants.map((one) => one.grantee_soldier_id)).toEqual([WHO.dana])
    expect(AccessGrantId.safeParse(input.grants[0]?.id).success).toBe(true)
    expect(toAssignInput(draft({ changes: grant(1, WHO.dana, ROLE.all) }), ZONE)).toMatchObject({ valid_to: null, replaces: [] })
  })
})
