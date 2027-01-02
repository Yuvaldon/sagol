import { SheetLinkId, type AuthIdentity, type BootstrapOwnerInput, type OrganizationId, type SheetLink, type SoldierId } from '@contracts'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { ContractHarness } from './harness'
import { NOW, errorOf, seedActor, seedRotation, valueOf } from './support'

// The sync to the company's sheet, as an administrator steers it (D-600): the commands alone, as no adapter here can run it.
// Sample data, test files only.

const SHEET = 'the-sheet'

export function describeSheetContract(
  createHarness: (sheetId?: string) => Promise<ContractHarness>,
  owner: AuthIdentity,
  inputOf: () => BootstrapOwnerInput,
): void {
  describe('the sync to the sheet (D-600)', () => {
    let harness: ContractHarness
    let organization: OrganizationId
    let dan: Awaited<ReturnType<typeof seedActor>>
    let noa: Awaited<ReturnType<typeof seedActor>>

    async function setUp(sheetId?: string) {
      harness = await createHarness(sheetId)
      harness.signIn(owner)
      const input = inputOf()
      valueOf(await harness.adapter.commands.organizations.bootstrapOwner(input))
      organization = input.organization.id
      dan = await seedActor(harness, organization, [], { anchor_type: 'self' })
      noa = await seedActor(harness, organization, [], { anchor_type: 'self' })
      await seedRotation(harness, organization, [dan.soldierId, noa.soldierId])
      harness.signIn(owner)
    }
    beforeEach(() => setUp(SHEET))
    afterEach(() => harness.dispose())

    const sheet = () => harness.adapter.commands.sheet
    const overview = async () => valueOf(await harness.adapter.repositories.sheet.overview())
    const link = async () => valueOf(await sheet().link({ id: SheetLinkId.parse(crypto.randomUUID()) }))
    /** What a run leaves once it read the sheet. */
    const wasRead = async (before: SheetLink, more: Partial<SheetLink> = {}) => {
      await harness.seed('sheet_links', [{ ...before, names: ['Dan', 'Noa'], checked_at: NOW, ...more }])
    }
    const match = (soldier_id: SoldierId, sheet_name: string | null) => sheet().match({ soldier_id, sheet_name })

    it('is linked paused, once, to the file the deploy offers', async () => {
      expect(await overview()).toMatchObject({ link: null, people: [], read_at: NOW })
      const linked = await link()
      expect(linked).toMatchObject({ sheet_id: SHEET, is_active: false, started_at: null, steps: [], failure: null, created_at: NOW })
      expect(await link()).toEqual(linked)
      expect((await overview())?.link).toEqual(linked)
      expect((await overview())?.unmatched.toSorted()).toEqual([dan.soldierId, noa.soldierId].toSorted())
    })

    it('starts only after the sheet was read, and keeps when it first did', async () => {
      const linked = await link()
      expect(errorOf(await sheet().setActive({ is_active: true })).code).toBe('validation_failed')
      await wasRead(linked, { failure: 'refused' })
      expect(errorOf(await sheet().setActive({ is_active: true })).code).toBe('validation_failed')
      const found = { name: 'Gil', start_date: null, end_date: null, status: 'approved' as const }
      await wasRead(linked, { steps: [{ kind: 'mark', soldier_id: dan.soldierId }], differences: [{ kind: 'lost_row', found }, { kind: 'name_gone', soldier_id: dan.soldierId }] })
      expect(valueOf(await sheet().setActive({ is_active: true }))).toMatchObject({
        is_active: true,
        started_at: NOW,
        steps: [],
        differences: [{ kind: 'name_gone', soldier_id: dan.soldierId }],
      })
      // While it goes on, the same says that a row others lost was seen to, and nothing else of it changes.
      const active = (await overview())?.link
      if (active === null || active === undefined) throw new Error('not linked')
      await harness.seed('sheet_links', [{ ...active, differences: [{ kind: 'lost_row', found }, ...active.differences] }])
      expect(valueOf(await sheet().setActive({ is_active: true }))).toEqual(active)
      expect(valueOf(await sheet().setActive({ is_active: false }))).toMatchObject({ is_active: false, started_at: NOW })
    })

    it('matches a soldier to a name that is there and free, or to nobody', async () => {
      await wasRead(await link())
      expect(errorOf(await match(dan.soldierId, 'Gil'))).toEqual({ code: 'validation_failed', issues: [{ path: ['sheet_name'], code: 'invalid_value' }] })
      expect(valueOf(await match(dan.soldierId, 'Dan'))).toMatchObject({ soldier_id: dan.soldierId, sheet_name: 'Dan', is_marked: false, is_overruled: false })
      expect(errorOf(await match(noa.soldierId, 'Dan'))).toEqual({ code: 'validation_failed', issues: [{ path: ['sheet_name'], code: 'already_exists' }] })
      expect(valueOf(await match(noa.soldierId, null)).sheet_name).toBeNull()
      expect((await overview())?.unmatched).toEqual([])
      const [person] = await harness.rows('sheet_people').then((rows) => rows.filter((row) => row.soldier_id === dan.soldierId))
      if (person === undefined) throw new Error('not matched')
      await harness.seed('sheet_people', [{ ...person, is_marked: true }])
      expect(valueOf(await match(dan.soldierId, 'Dan')).is_marked).toBe(true)
      expect(valueOf(await match(dan.soldierId, 'Noa'))).toMatchObject({ id: person.id, sheet_name: 'Noa', is_marked: false })
      expect(errorOf(await match(crypto.randomUUID() as SoldierId, 'Dan')).code).toBe('not_found')
    })

    it('asks to write over what was changed by hand only for who has a name there', async () => {
      await wasRead(await link())
      expect(errorOf(await sheet().overrule({ soldier_id: dan.soldierId })).code).toBe('not_found')
      valueOf(await match(dan.soldierId, 'Dan'))
      expect(valueOf(await sheet().overrule({ soldier_id: dan.soldierId })).is_overruled).toBe(true)
    })

    it('starts anew, and remembers nothing it wrote, when the deploy offers another file', async () => {
      const linked = await link()
      await wasRead(linked, { sheet_id: 'another', is_active: true, started_at: NOW })
      valueOf(await match(dan.soldierId, 'Dan'))
      valueOf(await sheet().overrule({ soldier_id: dan.soldierId }))
      expect(await link()).toMatchObject({ id: linked.id, sheet_id: SHEET, is_active: false, started_at: null, names: [], checked_at: null })
      expect((await overview())?.people).toMatchObject([{ sheet_name: 'Dan', is_overruled: false, is_marked: false }])
    })

    it('is an administrator’s alone, and where the deploy offers no sheet it is nobody’s', async () => {
      await wasRead(await link())
      harness.signIn(dan.identity)
      expect(await overview()).toBeNull()
      expect(errorOf(await sheet().link({ id: SheetLinkId.parse(crypto.randomUUID()) })).code).toBe('forbidden')
      expect(errorOf(await match(dan.soldierId, 'Dan')).code).toBe('forbidden')
      expect(errorOf(await sheet().setActive({ is_active: true })).code).toBe('forbidden')
      expect(errorOf(await sheet().overrule({ soldier_id: dan.soldierId })).code).toBe('forbidden')
      await harness.dispose()
      await setUp()
      expect(await overview()).toBeNull()
      expect(errorOf(await sheet().link({ id: SheetLinkId.parse(crypto.randomUUID()) })).code).toBe('not_found')
      expect(errorOf(await sheet().setActive({ is_active: true })).code).toBe('not_found')
    })

    it('is in no export', async () => {
      await wasRead(await link())
      expect(JSON.stringify(valueOf(await harness.adapter.transfer.exportOrganization()))).not.toContain(SHEET)
    })
  })
}
