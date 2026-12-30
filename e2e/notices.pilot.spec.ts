import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, openTab, signOut, waitForSettledScreen } from './support/workspace.ts'

// The bell (D-523), with a platoon of 18: a page on a phone, a window on a wide screen, and a press that leads to the
// request in its own list, with its row open, and back. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const main = (page: Page) => page.getByRole('main')
const bell = (page: Page) => main(page).getByRole('button', { name: new RegExp(`^${he.me.notificationsTitle}`) })
const cards = (page: Page) => page.getByRole('list', { name: he.me.notificationsTitle }).getByRole('button')
/** The card of her own request; the others are of the round, and no list of requests holds them. */
const own = (page: Page) => cards(page).filter({ hasText: '14.11 - ' })
const heading = (page: Page) => main(page).getByRole('heading', { level: 1 })

test.use({ actionTimeout: 8_000 })

test('the bell: a page on a phone, a window on a wide screen, and a card leads to its request', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page)
  // Read afresh: the words the setup had read aloud are still in the page while its clock stands.
  await page.goto('/?tab=today')
  await waitForSettledScreen(page)

  await test.step('it opens a page, with the bar in place and no drawer', async () => {
    await expect(bell(page)).toHaveAccessibleName(new RegExp(he.myLeaves.updatesUnread))
    await bell(page).tap()
    await expect(heading(page)).toHaveText(he.me.notificationsTitle)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(cards(page).first()).toContainText(he.me.notificationNew)
    await expect(page.getByRole('navigation', { name: he.workspace.navigation })).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('a card leads to its request, with its row open, and back returns to the page', async () => {
    await own(page).tap()
    await expect(heading(page)).toHaveText(he.me.myRequests)
    const row = main(page).locator('[data-request][aria-expanded="true"]')
    await expect(row).toHaveCount(1)
    await expect(main(page).getByRole('group', { name: he.leaves.actionsLabel })).toBeVisible()
    await row.tap()
    await expect(main(page).locator('[data-request][aria-expanded="true"]')).toHaveCount(0)
    await main(page).getByRole('button', { name: he.shell.back }).tap()
    await expect(heading(page)).toHaveText(he.me.notificationsTitle)
    // Seen now: nothing is new any more.
    await expect(cards(page).first()).not.toContainText(he.me.notificationNew)
    await main(page).getByRole('button', { name: he.shell.back }).tap()
    await expect(bell(page)).toHaveAccessibleName(he.me.notificationsTitle)
  })

  await test.step('the tab in sight goes to its first screen, and not back to the notifications', async () => {
    await bell(page).tap()
    await own(page).tap()
    await expect(heading(page)).toHaveText(he.me.myRequests)
    await page.getByRole('navigation', { name: he.workspace.navigation }).getByRole('button', { name: he.shell.tabMe, exact: true }).tap()
    await expect(main(page).getByRole('button', { name: he.account.signOut, exact: true })).toBeVisible()
    await openTab(page, 'today')
    await waitForSettledScreen(page)
  })

  await test.step('a leave of the round leads to "הסבב שלי", and back returns too', async () => {
    await bell(page).tap()
    await cards(page).filter({ hasText: '8.11 - ' }).tap()
    await expect(heading(page)).toHaveText(he.me.myRotation)
    await main(page).getByRole('button', { name: he.shell.back }).tap()
    await expect(heading(page)).toHaveText(he.me.notificationsTitle)
  })

  await test.step('an older address of the drawer opens the page', async () => {
    await page.goto('/?panel=notifications')
    await expect(heading(page)).toHaveText(he.me.notificationsTitle)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('on a wide screen it is a window under the bell', async () => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/?tab=today')
    await waitForSettledScreen(page)
    await bell(page).click()
    const window = page.getByRole('dialog', { name: he.me.notificationsTitle })
    const [box, under] = [await window.boundingBox(), await bell(page).boundingBox()]
    if (box === null || under === null) throw new Error('not drawn')
    expect(box.y).toBeGreaterThanOrEqual(under.y + under.height)
    expect(box.width).toBeLessThan(400)
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(window).toHaveCount(0)
    await expect(bell(page)).toBeFocused()
    await bell(page).click()
    await own(page).click()
    await expect(window).toHaveCount(0)
    await expect(heading(page)).toHaveText(he.me.myRequests)
  })
})
