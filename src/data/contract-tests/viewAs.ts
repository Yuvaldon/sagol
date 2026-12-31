import { LeaveId, SoldierId, SoldierPreferences, type AuthIdentity, type BootstrapOwnerInput, type Permission } from '@contracts'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ContractHarness } from './harness'
import { NOW, errorOf, seedActor, valueOf } from './support'

// An administrator looks at the app as another soldier, against the shared contract (D-507): the real policy answers as
// that soldier, only a full administrator may ask, and nobody is ever answered as themself instead. Sample data, test files only.

const VIEW_SOLDIERS: Permission = { resource: 'soldiers', action: 'view' }
const ACCESS_MANAGEMENT: readonly Permission[] = [
  { resource: 'access_grants', action: 'create' },
  { resource: 'access_grants', action: 'delete' },
  { resource: 'roles', action: 'update' },
]
const SELF = { anchor_type: 'self' } as const
const ORGANIZATION = { anchor_type: 'organization' } as const

const DEVICE = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/view-as',
  p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM',
  auth: 'tBHItJI5svbpez7KI4CCXg',
}

export function describeViewAsContract(
  createHarness: () => Promise<ContractHarness>,
  owner: AuthIdentity,
  bootstrapInput: () => BootstrapOwnerInput,
): void {
  describe('looking as another soldier (D-507)', () => {
    let harness: ContractHarness
    let ownerId: SoldierId
    let actor: Awaited<ReturnType<typeof seedActor>>
    let input: BootstrapOwnerInput

    beforeEach(async () => {
      harness = await createHarness()
      input = bootstrapInput()
      ownerId = input.soldier.id
      harness.signIn(owner)
      valueOf(await harness.adapter.commands.organizations.bootstrapOwner(input))
      actor = await seedActor(harness, input.organization.id, [VIEW_SOLDIERS], SELF)
    })
    afterEach(async () => {
      await harness.dispose()
    })

    it('tells an administrator, and nobody else, that they may', async () => {
      expect(valueOf(await harness.adapter.session.current())).toMatchObject({ soldier_id: ownerId, administrator_id: ownerId })
      harness.signIn(actor.identity)
      expect(valueOf(await harness.adapter.session.current())).not.toHaveProperty('administrator_id')
    })

    it('answers everything as the soldier, who need not have joined, and returns whole', async () => {
      const { adapter } = harness
      const accounts = await harness.rows('soldier_accounts')
      await harness.seed('soldier_accounts', accounts.filter((row) => row.soldier_id === actor.soldierId).map((row) => ({ ...row, revoked_at: NOW })))
      expect(valueOf(await adapter.repositories.soldiers.list({ include_archived: false }))).toHaveLength(2)

      harness.viewAs(actor.soldierId)
      expect(valueOf(await adapter.session.current())).toMatchObject({ identity: owner, soldier_id: actor.soldierId, administrator_id: ownerId })
      expect(valueOf(await adapter.repositories.soldiers.list({ include_archived: false })).map((row) => row.id)).toEqual([actor.soldierId])
      expect(valueOf(await adapter.repositories.roles.list({ include_archived: false }))).toEqual([])
      expect(errorOf(await adapter.repositories.organizations.current()).code).toBe('not_found')
      const manages = [{ permission: { resource: 'roles', action: 'update' }, target: { kind: 'organization' } }] as const
      expect(valueOf(await adapter.session.can(manages))).toEqual([false])

      harness.viewAs(null)
      expect(valueOf(await adapter.session.current())).toMatchObject({ soldier_id: ownerId })
      expect(valueOf(await adapter.session.can(manages))).toEqual([true])
    })

    it('writes as the soldier', async () => {
      harness.viewAs(actor.soldierId)
      valueOf(await harness.adapter.commands.accounts.updateMyPreferences({ expected_version: null, preferences: SoldierPreferences.parse({}) }))
      expect((await harness.rows('soldier_preferences')).map((row) => row.soldier_id)).toEqual([actor.soldierId])
    })

    it('refuses who is not a full administrator, an access manager included, and never answers as themself', async () => {
      const manager = await seedActor(harness, input.organization.id, [VIEW_SOLDIERS, ...ACCESS_MANAGEMENT], ORGANIZATION)
      for (const { identity } of [actor, manager]) {
        harness.signIn(identity)
        harness.viewAs(ownerId)
        expect(errorOf(await harness.adapter.session.current()).code).toBe('forbidden')
        expect(errorOf(await harness.adapter.repositories.soldiers.list({ include_archived: false })).code).toBe('forbidden')
        const save = await harness.adapter.commands.accounts.updateMyPreferences({ expected_version: null, preferences: SoldierPreferences.parse({}) })
        expect(errorOf(save).code).toBe('forbidden')
      }
      expect(await harness.rows('soldier_preferences')).toEqual([])
    })

    it('refuses a soldier who is not there, or is archived', async () => {
      harness.viewAs(SoldierId.parse(crypto.randomUUID()))
      expect(errorOf(await harness.adapter.session.current()).code).toBe('forbidden')
      const soldiers = await harness.rows('soldiers')
      await harness.seed('soldiers', soldiers.filter((row) => row.id === actor.soldierId).map((row) => ({ ...row, archived_at: NOW })))
      harness.viewAs(actor.soldierId)
      expect(errorOf(await harness.adapter.session.current()).code).toBe('forbidden')
    })

    it('never opens what the soldier wrote for themself, and writes no such note as them (D-534)', async () => {
      const leave_id = LeaveId.parse(crypto.randomUUID())
      expect(valueOf(await harness.adapter.session.current())).toMatchObject({ soldier_id: ownerId })
      harness.viewAs(actor.soldierId)
      expect(errorOf(await harness.adapter.repositories.leave_notes.mine({ leave_id })).code).toBe('forbidden')
      expect(errorOf(await harness.adapter.commands.leave_notes.save({ leave_id, body: 'As them' })).code).toBe('forbidden')
      expect(await harness.rows('leave_notes')).toEqual([])
    })

    it("leaves the administrator's browser theirs: no install is recorded for the soldier (D-351)", async () => {
      harness.viewAs(actor.soldierId)
      expect(errorOf(await harness.adapter.commands.notifications.subscribe(DEVICE)).code).toBe('forbidden')
      expect(errorOf(await harness.adapter.commands.notifications.unsubscribe({ endpoint: DEVICE.endpoint })).code).toBe('forbidden')
      expect(await harness.rows('push_subscriptions')).toEqual([])
    })
  })
}
