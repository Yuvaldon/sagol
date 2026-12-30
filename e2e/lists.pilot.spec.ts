import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, myRequestsList, openMePage, openRequests, requestsList, signOut, waitForSettledScreen } from './support/workspace.ts'

// The requests outside the board (D-520), with a platoon of 18: on "היום", on the page of requests and among a soldier's own,
// a row opens in its place and no drawer comes for it. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700

const card = (page: Page) => page.getByRole('main').getByRole('region', { name: he.today.approvals })
const press = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name, exact: true })

test.use({ actionTimeout: 8_000 })

test('the lists of requests: a row opens in its place, says what may be done, and no drawer comes', async ({ page }) => {
  test.setTimeout(SETUP_MS + 240_000)
  await setUpPlatoon(page)

  await test.step('on "היום" a request opens under itself, is declined only after a question, and is approved', async () => {
    await page.goto('/?tab=today')
    await waitForSettledScreen(page)
    const rows = card(page).locator('[data-request]')
    await expect(rows).toHaveCount(3)
    await rows.first().tap()
    await page.waitForTimeout(REST_MS)
    await expect(rows.first()).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(press(page, he.leaves.approve)).toBeInViewport({ ratio: 1 })
    await expect(press(page, he.leaves.edit)).toHaveCount(0)
    await expectNoAxeViolations(page)
    // A decline asks nothing (D-529): its row says so in its own place, the others can be answered, and "ביטול" undoes it.
    const answered = card(page).locator('[data-answered]')
    const place = await rows.first().boundingBox()
    await press(page, he.leaves.reject).tap()
    await expect(answered).toHaveCount(1)
    await expect(answered).toContainText(he.leaves.badgeRejected)
    await expect(page.getByRole('dialog').or(page.getByRole('alertdialog'))).toHaveCount(0)
    expect(Math.abs(((await answered.boundingBox())?.y ?? -999) - (place?.y ?? 0))).toBeLessThanOrEqual(2)
    await expect(rows).toHaveCount(2)
    await expectNoAxeViolations(page)
    await answered.getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(answered).toHaveCount(0)
    await expect(rows).toHaveCount(3)
    if ((await rows.first().getAttribute('aria-expanded')) !== 'true') await rows.first().tap()
    await press(page, he.leaves.approve).tap()
    await expect(answered).toContainText(he.leaves.badgeApproved)
    await expect(rows).toHaveCount(2)
    // Its seconds pass, and it goes.
    await expect(answered).toHaveCount(0, { timeout: 12_000 })
    await expect(rows).toHaveCount(2)
  })

  await test.step('one row of a list is open at a time, and the last one comes up from behind the bar', async () => {
    await page.setViewportSize({ width: 360, height: 640 })
    await openRequests(page)
    const rows = requestsList(page).locator('[data-request]')
    await expect(rows).toHaveCount(2)
    await rows.first().tap()
    await page.waitForTimeout(REST_MS)
    await rows.last().tap()
    await page.waitForTimeout(REST_MS)
    await expect(rows.first()).toHaveAttribute('aria-expanded', 'false')
    await expect(press(page, he.leaves.approve)).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })

  await signOut(page)
  await enterAsSoldier(page)

  await test.step('a soldier reads their own requests by their reason, with a sign for the approved one', async () => {
    await openMePage(page, 'requests')
    await waitForSettledScreen(page)
    const own = myRequestsList(page).getByRole('listitem')
    await expect(own).toHaveCount(1)
    await expect(own).toContainText('חתונה של אח')
    await expect(own).toContainText(he.leaves.badgeApproved)
    await expectNoAxeViolations(page)
    const row = own.locator('[data-request]')
    await row.tap()
    await page.waitForTimeout(REST_MS)
    await expect(press(page, he.board.cancelLeave)).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('a change is a form, so it is what has a drawer; it is put away with nothing changed', async () => {
    await press(page, he.leaves.edit).tap()
    const form = page.getByRole('dialog')
    await expect(form.getByRole('button', { name: he.common.save, exact: true })).toBeVisible()
    await form.getByRole('button', { name: he.common.close, exact: true }).tap()
    await expect(form).toHaveCount(0)
    await expect(myRequestsList(page).getByRole('listitem')).toHaveCount(1)
  })
})
