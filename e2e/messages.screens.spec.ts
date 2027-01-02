import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { drawer } from './support/leaves.ts'
import { COMMANDER, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { stubPush, subscribeCalls } from './support/push.ts'
import { OWNER, expectNoAxeViolations, openProfile, signIn, signOut, waitForSettledScreen } from './support/workspace.ts'

// A message of the administrator, read once at entry (D-576), and the invitation to notifications that follows it (D-575), in
// the pilot's two screens. Sample data, tests only.

const SETUP_MS = 120_000
const WORDS = 'מחר יוצאים ב־07:00. להביא נעליים גבוהות'

const invitation = (page: Page) => page.getByRole('region', { name: he.notifications.invitation.label })
const sentList = (page: Page) => drawer(page).getByRole('region', { name: he.messages.sentTitle })
const message = (page: Page) => page.getByRole('dialog', { name: new RegExp(`^${he.messages.from}`) })

async function openMessages(page: Page) {
  await openProfile(page)
  await page.getByRole('button', { name: he.navigation.tab, exact: true }).tap()
  await page.getByRole('button', { name: he.messages.title, exact: true }).tap()
  await expect(drawer(page).getByRole('textbox', { name: he.messages.body })).toBeVisible()
}

/** In the form's own place, with the picker of a request (D-585): nobody is chosen yet, and the names are pressed. */
async function chooseWhom(page: Page, names: readonly string[]) {
  await drawer(page).getByRole('button', { name: he.messages.whom }).tap()
  await expect(drawer(page).getByRole('heading', { name: he.messages.whom })).toBeVisible()
  for (const name of names) await drawer(page).locator('label').filter({ hasText: name }).tap()
  await drawer(page).getByRole('button', { name: he.request.chosen }).tap()
}

test.use({ actionTimeout: 8_000 })

test('a message waits for each soldier once, and then the phone is asked for notifications', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await stubPush(page)
  await setUpPlatoon(page)

  await test.step('"not now" puts the invitation away for good, and says where it stays', async () => {
    await expect(invitation(page)).toBeVisible()
    await expect(invitation(page)).toContainText(he.notifications.invitation.add)
    await expectNoAxeViolations(page)
    // Over a tool's page it does not stand, and it is there again after it.
    await openProfile(page)
    await page.getByRole('button', { name: he.navigation.tab, exact: true }).tap()
    await expect(page.getByRole('button', { name: he.messages.title, exact: true })).toBeVisible()
    await expect(invitation(page)).toHaveCount(0)
    await page.getByRole('main').getByRole('button', { name: he.shell.back, exact: true }).tap()
    await expect(invitation(page)).toBeVisible()
    await invitation(page).getByRole('button', { name: he.notifications.invitation.no }).tap()
    await expect(page.getByText(he.notifications.invitation.later)).toBeVisible()
    await page.reload()
    await waitForSettledScreen(page)
    await expect(invitation(page)).toHaveCount(0)
    expect(await subscribeCalls(page)).toBe(0)
  })

  await test.step('the administrator writes to everyone', async () => {
    await openMessages(page)
    const send = drawer(page).getByRole('button', { name: he.messages.send, exact: true })
    await expect(send).toBeDisabled()
    await drawer(page).getByLabel(he.messages.body).fill(WORDS)
    // Nobody is meant until they are chosen, as in a request (D-585): everyone is one press in the list.
    await expect(send).toBeDisabled()
    await drawer(page).getByRole('button', { name: he.messages.whom }).tap()
    await drawer(page).getByRole('button', { name: he.request.everyone, exact: true }).tap()
    await drawer(page).getByRole('button', { name: he.request.chosen }).tap()
    await expectNoAxeViolations(page)
    await send.tap()
    await expect(page.getByText(he.messages.sent, { exact: true })).toBeVisible()
    await expect(message(page)).toHaveCount(0)
  })

  await test.step('a soldier meets it at entry, and it goes once it was read', async () => {
    await page.goto('/')
    await signOut(page)
    await enterAsSoldier(page)
    await expect(message(page)).toBeVisible()
    await expect(message(page)).toContainText(WORDS)
    await expect(invitation(page)).toHaveCount(0)
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(message(page)).toBeVisible()
    await message(page).getByRole('button', { name: he.messages.understood }).tap()
    await expect(message(page)).toHaveCount(0)
  })

  await test.step('then the phone is asked, and the soldier is told that it works', async () => {
    await expect(invitation(page)).toBeVisible()
    await invitation(page).getByRole('button', { name: he.notifications.invitation.yes }).tap()
    await expect(page.getByText(he.notifications.invitation.on, { exact: true })).toBeVisible()
    expect(await subscribeCalls(page)).toBe(1)
    await page.reload()
    await waitForSettledScreen(page)
    await expect(message(page)).toHaveCount(0)
    await expect(invitation(page)).toHaveCount(0)
    // No row of a tool for who defines nothing, and so no way to the messages.
    await openProfile(page)
    await expect(page.getByRole('button', { name: he.navigation.tab, exact: true })).toHaveCount(0)
    await page.keyboard.press('Escape')
  })

  await test.step('the administrator sees that one read it, and takes it back', async () => {
    await signOut(page)
    await signIn(page, OWNER.email)
    await openMessages(page)
    const sent = drawer(page).getByRole('region', { name: he.messages.sentTitle })
    await expect(sent).toContainText(WORDS)
    await expect(sent).toContainText(new RegExp(`${he.messages.read} 1 ${he.messages.of} 1`))
    await expectNoAxeViolations(page)
    // A row opens in its place to all of it, and to what may be done.
    await sent.getByRole('button', { name: new RegExp(WORDS) }).tap()
    await waitForSettledScreen(page)
    await sent.getByRole('button', { name: he.messages.takeBack, exact: true }).tap()
    await page.getByRole('alertdialog').getByRole('button', { name: he.messages.takeBack, exact: true }).tap()
    await expect(sent).toHaveCount(0)
  })

  await test.step('a message to several names them, and the count is of them (D-585)', async () => {
    await chooseWhom(page, [`${SOLDIER.first} ${SOLDIER.last}`, `${COMMANDER.first} ${COMMANDER.last}`])
    await expectNoAxeViolations(page)
    await drawer(page).getByLabel(he.messages.body).fill('תורנות בשש')
    await drawer(page).getByRole('button', { name: he.messages.send, exact: true }).tap()
    await expect(page.getByText(he.messages.sent, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: he.messages.title, exact: true }).tap()
    await expect(sentList(page)).toContainText(COMMANDER.first)
    await expect(sentList(page)).toContainText(SOLDIER.first)
  })

  await test.step(`a message to one names them alone`, async () => {
    await chooseWhom(page, [`${SOLDIER.first} ${SOLDIER.last}`])
    await drawer(page).getByLabel(he.messages.body).fill('בוא אליי')
    await drawer(page).getByRole('button', { name: he.messages.send, exact: true }).tap()
    await expect(page.getByText(he.messages.sent, { exact: true })).toBeVisible()
    // What just happened is said over the drawer, and not on what it holds (D-580).
    await page.getByRole('button', { name: he.messages.title, exact: true }).tap()
    await expect(drawer(page).getByRole('region', { name: he.messages.sentTitle })).toContainText(SOLDIER.first)
    const top = async (at: Locator) => (await at.boundingBox())?.y ?? Number.NaN
    const said = page.locator('[role="status"]').getByText(he.messages.sent, { exact: true })
    await expect(said).toBeVisible()
    await expect.poll(async () => (await top(page.locator('[data-floating-sheet]'))) - (await top(said))).toBeGreaterThan(24)
  })
})
