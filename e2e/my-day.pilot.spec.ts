import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { requestLeave } from './support/leaves.ts'
import { NAMES, REQUEST, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, openTab, signOut, waitForSettledScreen } from './support/workspace.ts'

// "היום" of a soldier (D-532), with a platoon of 18: every request of theirs, each by itself with where it stands, and who is
// on base with them. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
/** Where a request stands, by its color (D-537): waits, settled. */
const [YELLOW, GREEN] = ['rgb(232, 142, 18)', 'rgb(15, 157, 111)']
const REASON = 'בר מצווה של אחיין'
const part = (page: Page, name: string) => page.getByRole('main').getByRole('region', { name })
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

test.use({ actionTimeout: 8_000 })

test('"היום" of a soldier: their requests, each with where it stands, and everyone who is with them', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page)
  await requestLeave(page, { type: REQUEST, from: ['19', '11', '2026'], to: ['20', '11', '2026'], reason: REASON })
  await openTab(page, 'today')
  await waitForSettledScreen(page)
  const requests = part(page, he.today.myRequests)
  const rows = requests.getByRole('listitem')

  await test.step('every request by itself: why it was asked for, its days, and a line and a sign that say where it stands', async () => {
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText('חתונה של אח')
    await expect(rows.nth(0)).toContainText('שבת 14.11 - ראשון 15.11')
    await expect(rows.nth(0)).toContainText(he.leaves.badgeApproved)
    await expect(rows.nth(0).locator('[data-line="approved"]')).toHaveCSS('border-inline-start-color', GREEN)
    await expect(rows.nth(1)).toContainText(REASON)
    await expect(rows.nth(1)).toContainText('חמישי 19.11 - שישי 20.11')
    await expect(rows.nth(1)).toContainText(he.board.waits)
    await expect(rows.nth(1).locator('[data-line="pending"]')).toHaveCSS('border-inline-start-color', YELLOW)
    // A leave of the round is no request.
    await expect(requests).not.toContainText(he.leaveTypes.rotationTypeName)
    await expectNoAxeViolations(page)
  })

  await test.step('a request opens in its place with what may be done, and no drawer comes', async () => {
    await rows.nth(1).locator('[data-request]').tap()
    await page.waitForTimeout(REST_MS)
    await expect(rows.nth(1).getByRole('button', { name: he.leaves.edit, exact: true })).toBeInViewport({ ratio: 1 })
    await expect(rows.nth(1).getByRole('button', { name: he.leaves.cancel, exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expectNoAxeViolations(page)
    await rows.nth(1).locator('[data-request]').tap()
  })

  await test.step('everyone on base today is named, one to a line, and nothing has to be opened', async () => {
    const withMe = part(page, he.today.withMe)
    const names = await withMe.getByRole('listitem').allTextContents()
    expect(names.length).toBeGreaterThan(6)
    expect(names.every((name) => NAMES.includes(name))).toBe(true)
    expect(names).not.toContain(`${SOLDIER.first} ${SOLDIER.last}`)
    await expect(withMe.getByRole('button')).toHaveCount(0)
    const lines = await withMe.getByRole('listitem').evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)))
    expect(new Set(lines).size).toBe(names.length)
  })

  await test.step('a small phone holds it with nothing cut sideways, and a request leaves once its last day passed', async () => {
    await page.setViewportSize({ width: 320, height: 640 })
    expect(await sideways(page)).toBe(false)
    await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'))
    await page.reload()
    await waitForSettledScreen(page)
    await expect(rows).toHaveCount(1)
    await expect(rows).toContainText(REASON)
  })
})
