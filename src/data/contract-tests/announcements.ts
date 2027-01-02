import { AnnouncementId, type AuthIdentity, type OrganizationId, type Permission, type SoldierId, type UnitId } from '@contracts'
import { beforeEach, describe, expect, it } from 'vitest'
import type { ContractHarness } from './harness'
import { NOW, errorOf, seedActor, valueOf } from './support'

// Messages of an administrator against the shared contract (D-576). Sample data, test files only.

const VIEW_LEAVES: Permission = { resource: 'leaves', action: 'view' }

export function describeAnnouncementContract(
  harnessOf: () => ContractHarness,
  claim: () => Promise<{ input: { organization: { id: OrganizationId }; soldier: { id: SoldierId }; root_unit_id: UnitId }; owner: AuthIdentity }>,
): void {
  const adapter = () => harnessOf().adapter

  describe('messages to the people (D-576)', () => {
    let organization: OrganizationId
    let ownerId: SoldierId
    let owner: AuthIdentity
    let yael: Awaited<ReturnType<typeof seedActor>>
    let omer: Awaited<ReturnType<typeof seedActor>>

    beforeEach(async () => {
      const claimed = await claim()
      organization = claimed.input.organization.id
      ownerId = claimed.input.soldier.id
      owner = claimed.owner
      yael = await seedActor(harnessOf(), organization, [VIEW_LEAVES], { anchor_type: 'self' })
      omer = await seedActor(harnessOf(), organization, [VIEW_LEAVES], { anchor_type: 'self' })
      harnessOf().signIn(owner)
    })

    const send = (body: string, soldier_id: SoldierId | null = null) =>
      adapter().commands.announcements.send({ id: AnnouncementId.parse(crypto.randomUUID()), soldier_id, soldier_ids: null, body })
    const sendTo = (body: string, soldier_ids: SoldierId[]) =>
      adapter().commands.announcements.send({ id: AnnouncementId.parse(crypto.randomUUID()), soldier_id: null, soldier_ids, body })
    const unread = async (identity: AuthIdentity) => {
      harnessOf().signIn(identity)
      const messages = valueOf(await adapter().repositories.announcements.unread())
      return messages.map((message) => message.body)
    }
    const sent = async () => {
      harnessOf().signIn(owner)
      return valueOf(await adapter().repositories.announcements.sent())
    }

    it('comes to everyone until each has read it, and the sender sees how many did', async () => {
      const message = valueOf(await send('  Bring your boots  '))
      expect(message).toMatchObject({ body: 'Bring your boots', author_id: ownerId, soldier_id: null, organization_id: organization, created_at: NOW })
      expect(await unread(owner)).toEqual([])
      expect(await unread(omer.identity)).toEqual(['Bring your boots'])
      expect(await unread(yael.identity)).toEqual(['Bring your boots'])
      expect(valueOf(await adapter().commands.announcements.read({ id: message.id }))).toBeNull()
      expect(valueOf(await adapter().commands.announcements.read({ id: message.id }))).toBeNull()
      expect(await unread(yael.identity)).toEqual([])
      expect(await unread(omer.identity)).toEqual(['Bring your boots'])
      expect(await harnessOf().rows('announcement_reads')).toHaveLength(1)
      expect(await sent()).toMatchObject([{ id: message.id, read_count: 1, reader_count: 2 }])
    })

    it('comes to the one it names and to nobody else', async () => {
      const message = valueOf(await send('Call me', yael.soldierId))
      expect(await unread(omer.identity)).toEqual([])
      expect(errorOf(await adapter().commands.announcements.read({ id: message.id })).code).toBe('not_found')
      expect(await unread(yael.identity)).toEqual(['Call me'])
      expect(await sent()).toMatchObject([{ read_count: 0, reader_count: 1 }])
    })

    it('comes to several it names, each reads it alone, and the count is of them (D-585)', async () => {
      const noa = await seedActor(harnessOf(), organization, [VIEW_LEAVES], { anchor_type: 'self' })
      harnessOf().signIn(owner)
      const message = valueOf(await sendTo('Guard duty at six', [yael.soldierId, noa.soldierId]))
      expect(message).toMatchObject({ soldier_id: null, soldier_ids: [yael.soldierId, noa.soldierId] })
      expect(await unread(omer.identity)).toEqual([])
      expect(errorOf(await adapter().commands.announcements.read({ id: message.id })).code).toBe('not_found')
      expect(await unread(noa.identity)).toEqual(['Guard duty at six'])
      expect(await unread(yael.identity)).toEqual(['Guard duty at six'])
      expect(valueOf(await adapter().commands.announcements.read({ id: message.id }))).toBeNull()
      expect(await sent()).toMatchObject([{ id: message.id, read_count: 1, reader_count: 2 }])
    })

    it('refuses several with one who is not there, one twice, and both one and several (D-585)', async () => {
      expect(errorOf(await sendTo('To whom', [yael.soldierId, crypto.randomUUID() as SoldierId])).code).toBe('not_found')
      expect(errorOf(await sendTo('Twice', [yael.soldierId, yael.soldierId])).code).toBe('validation_failed')
      expect(errorOf(await sendTo('Nobody', [])).code).toBe('validation_failed')
      const both = { id: AnnouncementId.parse(crypto.randomUUID()), soldier_id: omer.soldierId, soldier_ids: [yael.soldierId, omer.soldierId], body: 'Both' }
      expect(errorOf(await adapter().commands.announcements.send(both)).code).toBe('validation_failed')
      expect(await sent()).toEqual([])
    })

    it('comes to nobody once it is taken back', async () => {
      const message = valueOf(await send('By mistake'))
      expect(valueOf(await adapter().commands.announcements.takeBack({ id: message.id })).archived_at).toBe(NOW)
      expect(await sent()).toEqual([])
      expect(await unread(yael.identity)).toEqual([])
    })

    it('is for an administrator alone to send, to see and to take back', async () => {
      const message = valueOf(await send('Mine'))
      harnessOf().signIn(yael.identity)
      expect(errorOf(await send('Theirs')).code).toBe('forbidden')
      expect(errorOf(await adapter().repositories.announcements.sent()).code).toBe('forbidden')
      expect(errorOf(await adapter().commands.announcements.takeBack({ id: message.id })).code).toBe('forbidden')
      expect(await sent()).toHaveLength(1)
    })

    it('refuses an empty one, one sent twice and one to nobody there, and is in no export', async () => {
      expect(errorOf(await send('   ')).code).toBe('validation_failed')
      const message = valueOf(await send('Once'))
      expect(errorOf(await adapter().commands.announcements.send({ id: message.id, soldier_id: null, soldier_ids: null, body: 'Twice' })).code).toBe('validation_failed')
      expect(errorOf(await send('To whom', crypto.randomUUID() as SoldierId)).code).toBe('not_found')
      expect(JSON.stringify(valueOf(await adapter().transfer.exportOrganization()))).not.toContain('Once')
    })
  })
}
