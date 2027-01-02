import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { OWNER, expectNoAxeViolations, navigation, signIn, signOut, waitForSettledScreen } from './support/workspace.ts'

// From a request in its list to its place on the board and back (D-587), on a phone, in the pilot's two screens. Sample data,
// tests only.

const SETUP_MS = 120_000
const OTHER = 'יונתן מזרחי'
const REASON = 'חתונה של אח'

const main = (page: Page) => page.getByRole('main')
const row = (page: Page, name: string) => main(page).locator('[data-request]').filter({ hasText: name })
const sought = (page: Page) => main(page).locator('[data-sought]')
const panel = (page: Page) => page.locator(`section[aria-label="${he.board.dayPanel}"]:not([inert])`)

const placeOf = async (of: Locator) => {
  const box = await of.boundingBox()
  if (box === null) throw new Error('nothing is drawn there')
  return box
}

async function toPeople(page: Page) {
  await navigation(page).getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap()
  await waitForSettledScreen(page)
}

/** Opens a request in the list, and the board on it. Says how high the row stood. */
async function jump(page: Page, name: string): Promise<number> {
  await row(page, name).tap()
  await expect(row(page, name)).toHaveAttribute('aria-expanded', 'true')
  await waitForSettledScreen(page)
  const { y } = await placeOf(row(page, name))
  await main(page).getByRole('button', { name: he.screens.viewOnBoard, exact: true }).tap()
  await expect(sought(page).first()).toBeVisible()
  await waitForSettledScreen(page)
  return y
}

/** One press of the phone's back: the list, with the request open where it stood. */
async function back(page: Page, name: string, y: number) {
  await page.goBack()
  await expect(row(page, name)).toHaveAttribute('aria-expanded', 'true')
  await waitForSettledScreen(page)
  expect(Math.abs((await placeOf(row(page, name))).y - y)).toBeLessThanOrEqual(2)
  await expect(sought(page)).toHaveCount(0)
}

/** How far the middle of an element is from the middle of the screen, as a share of the screen. */
async function offMiddle(page: Page, of: Locator, axis: 'x' | 'y'): Promise<number> {
  const box = await placeOf(of)
  const screen = page.viewportSize()
  if (screen === null) throw new Error('the phone has a size')
  const [at, size, whole] = axis === 'x' ? [box.x, box.width, screen.width] : [box.y, box.height, screen.height]
  return Math.abs(at + size / 2 - whole / 2) / whole
}

test.use({ actionTimeout: 8_000 })

test('from a request to its place on the board, in each view, and back to it', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page, { asksOnly: true })
  const names = page.getByRole('list', { name: he.timeline.names })

  await test.step('the timeline opens on it, with everyone, over the conditions that were set there', async () => {
    await page.goto('/?view=timeline&presence=present')
    await expect(names).toBeVisible()
    await expect(names.locator('[data-soldier]').filter({ hasText: OTHER.split(' ')[0] ?? '' })).toHaveCount(0)
    const shown = await names.locator('[data-soldier]').count()
    await toPeople(page)
    const y = await jump(page, OTHER)
    expect(await names.locator('[data-soldier]').count()).toBeGreaterThan(shown)
    await expect(page.getByRole('group', { name: he.kit.chosen })).toHaveCount(0)
    // In the middle of the days, beside the names, and of the rows.
    expect(await offMiddle(page, sought(page).first(), 'x')).toBeLessThan(0.25)
    await expectNoAxeViolations(page)
    await back(page, OTHER, y)
  })

  await test.step('what was set on the board is back once it is opened as always', async () => {
    await main(page).getByRole('button', { name: he.screens.viewOnBoard, exact: true }).tap()
    await expect(sought(page).first()).toBeVisible()
    await navigation(page).getByRole('button', { name: new RegExp(`^${he.workspace.board}`) }).tap()
    await expect(sought(page)).toHaveCount(0)
    await expect(page.getByRole('group', { name: he.kit.chosen })).toBeVisible()
  })

  await test.step('the calendar opens on its first day, with its row among the day’s', async () => {
    await page.goto('/?view=calendar')
    await toPeople(page)
    const y = await jump(page, OTHER)
    await expect(panel(page)).toContainText(OTHER)
    await expect(main(page).locator('[data-day="2026-11-14"]')).toHaveAttribute('aria-pressed', 'true')
    await expectNoAxeViolations(page)
    await back(page, OTHER, y)
  })

  await test.step('the movements have it in the middle, and a search of the list stays', async () => {
    await page.goto('/?view=list')
    await toPeople(page)
    await page.getByRole('searchbox', { name: he.screens.searchRequests }).fill('יונתן')
    const y = await jump(page, OTHER)
    expect(await offMiddle(page, sought(page), 'y')).toBeLessThan(0.25)
    await expectNoAxeViolations(page)
    await back(page, OTHER, y)
    await expect(page.getByRole('searchbox', { name: he.screens.searchRequests })).toHaveValue('יונתן')
    await expect(main(page).locator('[data-request]')).toHaveCount(1)
  })

  await test.step('a change that is asked for shows the days that stand and the days asked for (D-557)', async () => {
    await signOut(page)
    await enterAsSoldier(page)
    await main(page).locator('[data-day="2026-11-14"]').tap()
    await main(page).locator('[data-day="2026-11-14"]').tap()
    await panel(page).locator('[data-request]').filter({ hasText: REASON }).tap()
    await waitForSettledScreen(page)
    await panel(page).getByRole('button', { name: he.leaves.requestChange, exact: true }).tap()
    const form = page.getByRole('dialog', { name: he.leaves.requestChange })
    await form.getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) }).tap()
    await form.getByRole('gridcell', { name: /17 בנובמבר/ }).tap()
    await form.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(form).toHaveCount(0)
    await signOut(page)
    await signIn(page, OWNER.email)
    await page.goto('/?view=timeline')
    await toPeople(page)
    await jump(page, SOLDIER.last)
    const line = names.locator('[data-soldier]').filter({ has: page.locator('[data-sought]') })
    await expect(line.locator('[data-sign="reason"]')).not.toHaveCount(0)
    await expect(line.locator('[data-sign="waiting"]')).toHaveCount(1)
  })
})
