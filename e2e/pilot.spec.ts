import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { TYPE, YAEL_NAME, enterAsYael, setUpFighter, signOut } from './support/fighter.ts'
import { choose, closeDrawer, drawer, openNewLeave, press, typeDate } from './support/leaves.ts'
import { expectNoAxeViolations, managePage, myRequestRow, myRequestsList, openMePage, openModule, openMyLeaves, openSetup, openTab, tab } from './support/workspace.ts'

// The pilot's scope (D-502), on a phone: what is out of sight has no row, no card and no door from a link, who manages
// keeps the definitions, and a soldier sees their days and asks for a leave. Sample data, tests only.

const ROUND_TYPE = `${he.onboarding.rotationGroupName} · ${he.leaveTypes.rotationTypeName}`

/** An address of a panel opens nothing: the app is up, and no drawer comes. */
async function expectNothingOpensAt(page: Page, address: string) {
  await page.goto(address)
  await expect(tab(page, 'today')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test('the pilot hides what is not in it, and a soldier sees their round and asks for a leave', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await setUpFighter(page)

  await test.step('the owner has the tools of the pilot, and none of the hidden ones', async () => {
    await openTab(page, 'manage')
    const row = (name: string) => managePage(page).getByRole('button', { name, exact: true })
    await expect(row(he.soldiers.open)).toBeVisible()
    await expect(row(he.deployments.open)).toBeVisible()
    await expect(row(he.dashboard.open)).toHaveCount(0)
    await expect(row(he.manage.round.row)).toHaveCount(0)
    await openSetup(page)
    await expect(row(he.tags.open)).toBeVisible()
    await expect(row(he.roles.open)).toBeVisible()
    await expect(row(he.properties.open)).toHaveCount(0)
    await expect(row(he.tagCategories.open)).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('a new rotation asks for no report owner', async () => {
    await openModule(page, he.deployments.open)
    await drawer(page).getByRole('button', { name: he.deployments.new }).first().click()
    await expect(page.getByLabel(he.deployments.name)).toBeVisible()
    await expect(drawer(page).getByRole('combobox', { name: he.deployments.reportOwner })).toHaveCount(0)
    await closeDrawer(page)
  })

  await test.step('the report is there, with nothing to confirm', async () => {
    await openTab(page, 'today')
    await page.getByRole('button', { name: new RegExp(`^${he.presence.title}`) }).first().click()
    const report = page.getByRole('dialog', { name: he.presence.title })
    await expect(report.getByRole('button', { name: he.presence.copy })).toBeVisible()
    await expect(report.getByRole('button', { name: he.presence.confirm })).toHaveCount(0)
    await expect(report.getByText(he.presence.statusNotYet, { exact: true })).toHaveCount(0)
    await expect(report.getByRole('button', { name: he.presence.span })).toHaveCount(0)
    // Yael has no unit, so the report of the owner's own unit does not hold her; the one of everyone does.
    await choose(page, he.presence.unit, he.workspace.wholeOrganization, report)
    // What is copied is what is on the screen: the group's name and the soldier's, with no unit beside it.
    await expect(report.getByRole('region', { name: new RegExp(`^${he.presence.groups.present}`) })).toContainText(YAEL_NAME)
    await report.getByRole('button', { name: he.presence.copy }).click()
    await expect(report.getByRole('status')).toHaveText(he.presence.copied)
    const lines = (await page.evaluate(() => navigator.clipboard.readText())).split('\n').map((line) => line.slice(1))
    expect(lines).toContain(YAEL_NAME)
    await report.getByRole('button', { name: he.common.close }).click()
  })

  await test.step('the commander puts Yael at home for a round, approved', async () => {
    await openNewLeave(page)
    await drawer(page).getByRole('combobox', { name: he.leaves.soldier }).fill(YAEL_NAME)
    await page.getByRole('option', { name: YAEL_NAME, exact: true }).click()
    await choose(page, he.leaves.type, ROUND_TYPE)
    await typeDate(page, he.leaves.from, '16', '11', '2026')
    await typeDate(page, he.leaves.to, '19', '11', '2026')
    await press(page, 'switch', he.leaves.approveNow)
    await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('a link to a hidden part opens nothing', async () => {
    await expectNothingOpensAt(page, '/?panel=dashboard')
    await expectNothingOpensAt(page, '/?panel=properties')
    await expectNothingOpensAt(page, '/?panel=leaves&entity=round')
    await page.goto('/')
  })

  await signOut(page)
  await enterAsYael(page)

  await test.step('Yael sees her days at home, and the round is not among her requests', async () => {
    await openMePage(page, 'rotation')
    await expect(page.getByRole('main')).toContainText(he.me.myRotation)
    await expectNoAxeViolations(page)
    await openMyLeaves(page)
    await expect(myRequestsList(page)).toContainText(he.me.noRequests)
  })

  await test.step('she has no definitions to walk into', async () => {
    await expect(tab(page, 'manage')).toHaveCount(0)
    await expectNothingOpensAt(page, '/?panel=leave_types')
    await page.goto('/')
  })

  await test.step('she asks for a leave, and it waits', async () => {
    await openNewLeave(page)
    await choose(page, he.leaves.type, TYPE)
    await typeDate(page, he.leaves.from, '24', '11', '2026')
    await typeDate(page, he.leaves.to, '25', '11', '2026')
    await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await openMyLeaves(page)
    const row = myRequestRow(page, TYPE)
    await expect(row).toContainText(he.board.waits)
    // While it waits it can be taken back, and nothing else (D-555).
    await row.getByRole('button').click()
    const acts = row.locator('[data-unfold]').getByRole('button')
    await expect(acts).toHaveText([he.leaves.cancel])
  })
})
