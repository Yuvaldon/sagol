import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { YAEL, YAEL_NAME, enterAsYael, makeFighterRole, signOut } from './support/fighter.ts'
import { NOW, ROTATION, choose, closeDrawer, createType, drawer, typeDate } from './support/leaves.ts'
import { leavesFile, soldiersFile, type LoadLeave, type LoadSoldier } from './support/load.ts'
import { addUnit, enterAsOwner, myRequestsList, openMePage, openModule, openMyLeaves } from './support/workspace.ts'

// The pilot's load, rehearsed with invented people (D-502): a platoon of 18 and its rotation's days at home enter through
// the import screen, by the commands a person's own typing runs; then one of the soldiers signs in and sees theirs.

const UNIT = 'מחלקה א'
const REQUEST_TYPE = 'בקשה אישית'
const NAMES = ['איתי', 'נועם', 'יונתן', 'עומר', 'אורי', 'דניאל', 'אריאל', 'יואב', 'רועי', 'עידו', 'תומר', 'אלון', 'נדב', 'איתמר', 'עמית', 'גיא', 'אביב']
const PLATOON: readonly LoadSoldier[] = [
  { first: YAEL.first, last: YAEL.last, personalId: YAEL.personalId, email: YAEL.email },
  ...NAMES.map((first, index) => ({ first, last: 'לדוגמה', personalId: String(9_800_001 + index), email: null })),
]
/** The days at home of the two halves, who take turns. */
const HOME = [
  [['2026-11-08', '2026-11-13'], ['2026-11-22', '2026-11-27']],
  [['2026-11-01', '2026-11-06'], ['2026-11-15', '2026-11-20']],
] as const

interface ExportedRow {
  readonly id: string
  readonly name?: string
  readonly first_name?: string
  readonly last_name?: string
}
type ExportedTables = Readonly<Record<'units' | 'soldiers' | 'deployments' | 'leave_types' | 'leaves', readonly ExportedRow[]>>

async function openTransfer(page: Page) {
  await openModule(page, he.transfer.open)
  await expect(drawer(page).getByRole('heading', { name: he.transfer.importTitle, exact: true })).toBeVisible()
}

/** The organization as its own export gives it: the ids a load file names come from here. */
async function exported(page: Page): Promise<ExportedTables> {
  await openTransfer(page)
  const download = page.waitForEvent('download')
  await drawer(page).getByRole('button', { name: he.transfer.export }).click()
  const { tables } = JSON.parse(await readFile(await (await download).path(), 'utf8')) as { readonly tables: ExportedTables }
  await closeDrawer(page)
  return tables
}

function idOf(rows: readonly ExportedRow[], name: string): string {
  const row = rows.find((one) => one.name === name || `${one.first_name ?? ''} ${one.last_name ?? ''}` === name)
  if (row === undefined) throw new Error(`the export has no ${name}`)
  return row.id
}

async function pickFile(page: Page, name: string, text: string) {
  await drawer(page).locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) })
}

async function load(page: Page, name: string, text: string, count: number) {
  await openTransfer(page)
  await pickFile(page, name, text)
  await expect(drawer(page).getByText(`${he.transfer.readyCount} ${String(count)}`)).toBeVisible()
  await drawer(page).getByRole('button', { name: he.transfer.import, exact: true }).click()
  await expect(drawer(page).getByText(`${he.transfer.importedCount} ${String(count)}`)).toBeVisible()
  await closeDrawer(page)
}

test('a platoon and its days at home load through the import, and a soldier sees theirs', async ({ page }) => {
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  await openModule(page, he.units.open)
  await addUnit(page, UNIT)
  await closeDrawer(page)
  await openModule(page, he.leaveTypes.open)
  await createType(page, { name: REQUEST_TYPE, color: he.palette.teal })
  await closeDrawer(page)
  await makeFighterRole(page)

  await test.step('the soldiers', async () => {
    const { units } = await exported(page)
    await load(page, 'soldiers.json', soldiersFile(PLATOON, idOf(units, UNIT), '2026-11-01'), PLATOON.length)
  })

  await test.step('the rotation of the whole platoon, made by hand', async () => {
    await openModule(page, he.deployments.open)
    await drawer(page).getByRole('button', { name: he.deployments.new }).first().click()
    await page.getByLabel(he.deployments.name).fill(ROTATION.name)
    await choose(page, he.deployments.unit, UNIT)
    await typeDate(page, he.deployments.from, ...ROTATION.from)
    await typeDate(page, he.deployments.to, ...ROTATION.to)
    await page.getByRole('button', { name: he.common.create }).click()
    await expect(drawer(page).getByRole('heading', { name: he.deployments.membersTitle })).toBeVisible()
    await closeDrawer(page)
  })

  await test.step('the days at home and an approved request; the same file again is refused whole', async () => {
    const tables = await exported(page)
    const round = idOf(tables.leave_types, he.leaveTypes.rotationTypeName)
    const home: LoadLeave[] = PLATOON.flatMap((soldier, index) =>
      HOME[index % 2 === 0 ? 0 : 1].map(([from, to]) => ({
        soldierId: idOf(tables.soldiers, `${soldier.first} ${soldier.last}`),
        typeId: round,
        from,
        to,
        reason: null,
      })),
    )
    const request: LoadLeave = {
      soldierId: idOf(tables.soldiers, YAEL_NAME),
      typeId: idOf(tables.leave_types, REQUEST_TYPE),
      from: '2026-11-17',
      to: '2026-11-18',
      reason: 'חתונה',
    }
    const file = leavesFile([...home, request], idOf(tables.deployments, ROTATION.name))
    await load(page, 'leaves.json', file, home.length + 1)
    await openTransfer(page)
    await pickFile(page, 'leaves.json', file)
    await expect(drawer(page).getByRole('list', { name: he.transfer.refusedLabel })).toBeVisible()
    await closeDrawer(page)
    expect((await exported(page)).leaves).toHaveLength(home.length + 1)
  })

  await signOut(page)
  await enterAsYael(page)

  await test.step('Yael sees her days at home in her month, and only her request among her requests', async () => {
    await openMePage(page, 'rotation')
    const day = (date: string) => page.getByRole('main').getByRole('gridcell', { name: new RegExp(`, ${date} בנובמבר`) }).first()
    await expect(day('8')).toHaveAccessibleName(new RegExp(he.kit.dayAway))
    await expect(day('13')).toHaveAccessibleName(new RegExp(he.kit.dayAway))
    await expect(day('14')).toHaveAccessibleName(new RegExp(he.kit.dayBase))
    await expect(day('27')).toHaveAccessibleName(new RegExp(he.kit.dayAway))
    await openMyLeaves(page)
    await expect(myRequestsList(page).getByRole('listitem')).toHaveCount(1)
    await expect(myRequestsList(page)).toContainText(REQUEST_TYPE)
  })
})
