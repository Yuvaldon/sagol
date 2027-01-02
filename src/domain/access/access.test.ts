import { ACCESS_AREAS, AccessGrant, PERMISSION_ACTIONS_BY_RESOURCE, Permission, RoleId, SoldierId, Timestamp } from '@contracts'
import { describe, expect, it } from 'vitest'
import { ACCESS_MANAGEMENT_PERMISSIONS, can, createPolicyContext, isAdministrator, type PolicyContext } from '../policy'
import { CLOCK, LEVEL, NOW, RANK, ROLE, S, SOLDIER_NAMES, noScope, p, soldierTarget, uuid, world, type Row, type SoldierName, type World } from '../testing'
import { accessSteps, backgroundPairs, heldTemplates, levelsOf, pairsOfStep, stepOf, withLevels, type AccessLevels } from './index'

const key = (pair: { readonly resource: string; readonly action: string }) => `${pair.resource}:${pair.action}`
const keys = (pairs: readonly Permission[]) => pairs.map(key).toSorted()
const EVERY = Object.entries(PERMISSION_ACTIONS_BY_RESOURCE).flatMap(([resource, actions]) => actions.map((action) => `${resource}:${action}`))
const NOTHING: AccessLevels = { requests: 'none', people: 'none', joins: 'none', setup: 'none', access: 'none' }

describe('the scale of a template (D-610)', () => {
  it('holds every pair there is, each once, in one area or in the background', () => {
    const all = [...backgroundPairs(), ...ACCESS_AREAS.flatMap((area) => pairsOfStep(area, 'approve'))].map(key)
    expect(all.toSorted()).toEqual(EVERY.toSorted())
    expect(new Set(all).size).toBe(all.length)
  })

  it('keeps every step of an area inside the next one', () => {
    for (const area of ACCESS_AREAS) {
      const steps = accessSteps(area)
      expect(steps[0]).toBe('none')
      steps.slice(1).forEach((step, index) => {
        const before = keys(pairsOfStep(area, steps[index] ?? 'none'))
        expect(keys(pairsOfStep(area, step))).toEqual(expect.arrayContaining(before))
        expect(pairsOfStep(area, step).length).toBeGreaterThan(before.length)
      })
    }
  })

  it('reads back the step it wrote, in every area', () => {
    for (const area of ACCESS_AREAS) for (const step of accessSteps(area)) expect(levelsOf(withLevels([], { ...NOTHING, [area]: step }))).toEqual({ ...NOTHING, [area]: step })
  })

  it('changes what was approved only from the step that approves', () => {
    const edit = keys(pairsOfStep('requests', 'edit'))
    for (const change of ['leaves:update', 'leaves:delete', 'leaves:approve', 'leaves:duplicate']) expect(edit).not.toContain(change)
    expect(edit).toContain('leaves:create')
  })

  it('never shows a role below what it can do, and leaves an area that did not move as it is', () => {
    const own = [p('leaves', 'view'), p('leaves', 'create'), p('leaves', 'approve'), p('soldiers', 'view')]
    expect(stepOf(own, 'requests')).toBe('approve')
    const kept = withLevels(own, { ...levelsOf(own), people: 'edit' })
    expect(kept.filter((pair) => pair.resource === 'leaves').map(key)).toEqual(['leaves:view', 'leaves:create', 'leaves:approve'])
    expect(kept.map(key)).toContain('soldiers:delete')
  })

  it('takes away what a lower step does not hold', () => {
    const before = withLevels([], { ...NOTHING, requests: 'approve', access: 'edit' })
    const after = withLevels(before, { ...NOTHING, requests: 'view', access: 'none' })
    expect(keys(after)).toEqual(keys([...backgroundPairs(), ...pairsOfStep('requests', 'view')]))
  })
})

// ------------------------------------------------------------ what a template gives

type Grant = Row<'access_grants'>
const TEMPLATE = RoleId.parse(uuid(399))

/** The sample world with a template that holds `levels` over `reach`. */
function withTemplate(levels: Partial<AccessLevels>, reach: { reach: 'self' | 'level' | 'organization'; reach_level_id?: typeof LEVEL.platoon | null }, given: readonly Partial<Grant>[], start: World = world()): PolicyContext {
  const pairs = withLevels([], { ...NOTHING, ...levels })
  const [model] = start.access_grants
  if (model === undefined) throw new Error('The sample world has no grant')
  return createPolicyContext(
    {
      ...start,
      roles: [...start.roles, { id: TEMPLATE, archived_at: null, reach: reach.reach, reach_level_id: reach.reach_level_id ?? null }],
      role_permissions: [...start.role_permissions, ...pairs.map((pair) => ({ ...pair, role_id: TEMPLATE }))],
      access_grants: [
        ...start.access_grants,
        ...given.map((fields, index): Grant => ({ ...model, ...noScope, id: AccessGrant.shape.id.parse(uuid(650 + index)), role_id: TEMPLATE, anchor_type: 'role', subject_rank_constraint: 'any', valid_from: '2026-11-01T00:00:00Z', valid_to: null, revoked_at: null, paused_at: null, ...fields })),
      ],
    },
    CLOCK,
  )
}
const PLATOON = { reach: 'level', reach_level_id: LEVEL.platoon } as const
const approve = p('leaves', 'approve')

describe('a template given to a person (D-610)', () => {
  it('reaches the unit its role names, wherever the holder is in it', () => {
    const context = withTemplate({ requests: 'approve' }, PLATOON, [{ grantee_soldier_id: S.f11 }])
    expect(can(context, S.f11, approve, soldierTarget('f12'))).toBe(true)
    expect(can(context, S.f11, approve, soldierTarget('sc11'))).toBe(true)
    expect(can(context, S.f11, approve, soldierTarget('f21'))).toBe(false)
  })

  it('never lets a holder approve or change what was approved of their own, and lets them ask', () => {
    const context = withTemplate({ requests: 'approve' }, PLATOON, [{ grantee_soldier_id: S.f11 }])
    for (const action of ['approve', 'update', 'duplicate'] as const) expect(can(context, S.f11, p('leaves', action), soldierTarget('f11'))).toBe(false)
    expect(can(context, S.f11, p('leaves', 'create'), soldierTarget('f11'))).toBe(true)
    expect(can(context, S.f11, p('leaves', 'view'), soldierTarget('f11'))).toBe(true)
  })

  it('leaves their own record to who runs the whole organization’s permissions', () => {
    const context = withTemplate({ requests: 'approve', people: 'edit', joins: 'approve', setup: 'edit', access: 'edit' }, { reach: 'organization' }, [{ grantee_soldier_id: S.f11 }])
    expect(can(context, S.f11, approve, soldierTarget('f11'))).toBe(true)
    expect(isAdministrator(context, S.f11)).toBe(true)
    const narrow = withTemplate({ requests: 'approve', access: 'edit' }, PLATOON, [{ grantee_soldier_id: S.f11 }])
    expect(can(narrow, S.f11, approve, soldierTarget('f11'))).toBe(false)
  })

  it('a fixed one stands in place of what the rank gives, and the default stays', () => {
    const before = createPolicyContext(world(), CLOCK)
    expect(can(before, S.sc11, approve, soldierTarget('f12'))).toBe(true)
    const context = withTemplate({ requests: 'view' }, PLATOON, [{ grantee_soldier_id: S.sc11 }])
    expect(can(context, S.sc11, approve, soldierTarget('f12'))).toBe(false)
    expect(can(context, S.sc11, p('leaves', 'view'), soldierTarget('f12'))).toBe(true)
    expect(can(context, S.sc11, p('leaves', 'create'), soldierTarget('sc11'))).toBe(true)
  })

  it('one with an end only adds, and is over at its end', () => {
    const until = '2026-11-07T22:00:00Z'
    const given = [{ grantee_soldier_id: S.sc11, valid_to: until }]
    const context = withTemplate({ people: 'edit' }, PLATOON, given)
    expect(can(context, S.sc11, approve, soldierTarget('f12'))).toBe(true)
    expect(can(context, S.sc11, p('soldiers', 'update'), soldierTarget('f12'))).toBe(true)
    const over = withTemplate({ people: 'edit' }, PLATOON, [{ grantee_soldier_id: S.sc11, valid_to: '2026-11-03T22:00:00Z' }])
    expect(can(over, S.sc11, p('soldiers', 'update'), soldierTarget('f12'))).toBe(false)
  })

  it('gives nothing while it is switched off, and what it stood in place of is back', () => {
    const context = withTemplate({ people: 'edit' }, PLATOON, [{ grantee_soldier_id: S.sc11, paused_at: NOW }])
    expect(can(context, S.sc11, p('soldiers', 'update'), soldierTarget('f12'))).toBe(false)
    expect(can(context, S.sc11, approve, soldierTarget('f12'))).toBe(true)
  })

  it('follows its role: another "על מי" moves everyone who holds it', () => {
    const wider = withTemplate({ requests: 'view' }, { reach: 'organization' }, [{ grantee_soldier_id: S.f11 }])
    expect(can(wider, S.f11, p('leaves', 'view'), soldierTarget('f21'))).toBe(true)
    const self = withTemplate({ people: 'view' }, { reach: 'self' }, [{ grantee_soldier_id: S.f11 }])
    expect(can(self, S.f11, p('soldiers', 'view'), soldierTarget('f12'))).toBe(false)
  })

  it('a role that is not a template yet neither gives nor takes the place of anything', () => {
    const start = world()
    const [model] = start.access_grants
    if (model === undefined) throw new Error('The sample world has no grant')
    const context = createPolicyContext({ ...start, access_grants: [...start.access_grants, { ...model, ...noScope, grantee_soldier_id: S.sc11, role_id: ROLE.viewer, anchor_type: 'role', valid_to: null }] }, CLOCK)
    expect(can(context, S.sc11, approve, soldierTarget('f12'))).toBe(true)
  })

  it('changes nothing for anyone while nobody was given one (the move itself)', () => {
    const before = createPolicyContext(world(), CLOCK)
    const after = withTemplate({ requests: 'approve', access: 'edit' }, { reach: 'organization' }, [])
    const held = (context: PolicyContext, name: SoldierName) => context.permissionsOf(S[name])
    for (const name of SOLDIER_NAMES) expect(held(after, name)).toEqual(held(before, name))
  })

  it('needs the management pairs to be an access manager', () => {
    expect(keys(pairsOfStep('access', 'edit'))).toEqual(expect.arrayContaining(ACCESS_MANAGEMENT_PERMISSIONS.map(key)))
    expect(can(withTemplate({ access: 'edit' }, PLATOON, [{ grantee_soldier_id: S.pc1 }]), S.pc1, p('roles', 'update'), { kind: 'organization' })).toBe(false)
  })
})

// ------------------------------------------------------------------ who holds what

const soldier = { id: SoldierId.parse(uuid(900)), command_rank_id: RANK.squad }
const now = Timestamp.parse(NOW)

function grant(n: number, fields: Partial<AccessGrant>): AccessGrant {
  return AccessGrant.parse({
    id: uuid(n), organization_id: uuid(999), grantee_soldier_id: soldier.id, role_id: ROLE.viewer, anchor_type: 'role', ...noScope, subject_rank_constraint: 'any',
    valid_from: '2026-11-01T00:00:00Z', valid_to: null, reason: null, granted_by: null, granted_at: '2026-11-01T00:00:00Z', revoked_at: null, revoked_by: null, paused_at: null, paused_by: null,
    ...fields,
  })
}

describe('what a person holds (D-610)', () => {
  const bindings = world().rank_role_bindings as never
  const held = (grants: readonly AccessGrant[], rank = soldier.command_rank_id as typeof RANK.squad | null) =>
    heldTemplates({ ...soldier, command_rank_id: rank }, { grants, bindings, baseline: ROLE.baseline, now }).map(({ source, role_id, grant: one }) => [source, role_id, one?.valid_to ?? null])

  it('names the default for who holds nothing else, and the rank’s own before it', () => {
    expect(held([], null)).toEqual([['default', ROLE.baseline, null]])
    expect(held([])).toEqual([['rank', ROLE.approver, null]])
  })

  it('puts the fixed first, then the nearest end, and leaves out what is over, taken back or another’s', () => {
    const grants = [
      grant(1, { valid_to: '2026-11-20T00:00:00Z' }),
      grant(2, { valid_to: '2026-11-10T00:00:00Z', role_id: ROLE.admin }),
      grant(3, {}),
      grant(4, { valid_to: '2026-11-02T00:00:00Z' }),
      grant(5, { revoked_at: '2026-11-02T00:00:00Z', revoked_by: null }),
      grant(6, { grantee_soldier_id: S.f11 }),
    ]
    expect(held(grants)).toEqual([
      ['grant', ROLE.viewer, null],
      ['grant', ROLE.admin, '2026-11-10T00:00:00Z'],
      ['grant', ROLE.viewer, '2026-11-20T00:00:00Z'],
    ])
  })

  it('keeps one that is switched off, beside what counts in its place', () => {
    expect(held([grant(1, { paused_at: '2026-11-02T00:00:00Z' })])).toEqual([['rank', ROLE.approver, null], ['grant', ROLE.viewer, null]])
  })
})
