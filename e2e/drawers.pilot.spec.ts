import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag } from './support/touch.ts'
import { expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The one drawer of a phone (D-521), with a platoon of 18 and a finger: it floats, says what may be done, and closes in
// every way; a row it would cover comes up above it. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
const GAP = 8

const dialog = (page: Page) => page.getByRole('dialog')
const sheet = (page: Page) => page.locator('[data-floating-sheet]')
const board = (page: Page) => page.getByRole('region', { name: he.timeline.label })
const row = (page: Page, name: string) => board(page).locator('[data-soldier]').filter({ hasText: name })

async function openGantt(page: Page) {
  await page.goto('/?tab=board&view=timeline')
  await expect(board(page)).toBeVisible()
  await waitForSettledScreen(page)
}

/** Presses the waiting request on a soldier's row. */
async function pressRequest(page: Page, name: string) {
  // What may be done with a leave is still asked as the board shows: until it is known, a press only marks the row.
  await expect(async () => {
    if ((await dialog(page).count()) === 0) await row(page, name).getByRole('button', { name: new RegExp(he.leaves.statusPending) }).tap()
    await expect(dialog(page)).toHaveCount(1, { timeout: 1_000 })
  }).toPass({ timeout: 10_000 })
  await page.waitForTimeout(REST_MS)
}

test.use({ actionTimeout: 8_000 })

test('the drawer of a phone: one shape, only what may be done, and every way to close it', async ({ page }) => {
  test.setTimeout(SETUP_MS + 240_000)
  await setUpPlatoon(page)

  await test.step('it floats, as tall as what it holds, over a screen that is not dimmed', async () => {
    for (const [width, height] of [[360, 780], [390, 844], [430, 932]] as const) {
      await page.setViewportSize({ width, height })
      await openGantt(page)
      await pressRequest(page, 'יואב דהן')
      const box = await sheet(page).boundingBox()
      if (box === null) throw new Error('no drawer')
      expect(Math.round(box.x)).toBe(GAP)
      expect(Math.round(width - box.x - box.width)).toBe(GAP)
      expect(Math.round(height - box.y - box.height)).toBe(GAP)
      expect(box.height).toBeLessThan(height / 2)
      await expect(page.getByRole('button', { name: he.kit.drawerGrow })).toHaveCount(0)
      await dialog(page).getByRole('button', { name: he.common.close }).tap()
      await expect(dialog(page)).toHaveCount(0)
    }
  })

  await test.step('it says whose it is, and offers the two answers and nothing else', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openGantt(page)
    await pressRequest(page, 'יואב דהן')
    await expect(dialog(page).getByRole('heading', { name: 'יואב דהן' })).toBeVisible()
    const offered = dialog(page).getByRole('group', { name: he.leaves.actionsLabel }).getByRole('button')
    await expect(offered).toHaveText([he.leaves.approve, he.leaves.reject])
    await expect(dialog(page)).toContainText('אירוע משפחתי')
    await expectNoAxeViolations(page)
  })

  await test.step('its history opens in it, with nowhere to write (D-526)', async () => {
    await dialog(page).getByRole('button', { name: he.leaves.historyOnly, exact: true }).tap()
    await expect(dialog(page)).toContainText(he.leaves.eventCreated)
    await expect(dialog(page).getByRole('textbox')).toHaveCount(0)
  })

  await test.step('a pull down, a press beside it, Escape and back each close it, and nothing else happens', async () => {
    const box = await sheet(page).boundingBox()
    if (box === null) throw new Error('no drawer')
    await drag(page, { x: 195, y: box.y + 30 }, { x: 195, y: box.y + 230 }, { hold: 60 })
    await expect(dialog(page)).toHaveCount(0)
    await pressRequest(page, 'יואב דהן')
    await page.touchscreen.tap(195, 200)
    await expect(dialog(page)).toHaveCount(0)
    await page.waitForTimeout(REST_MS)
    await expect(dialog(page)).toHaveCount(0)
    await pressRequest(page, 'יואב דהן')
    await page.keyboard.press('Escape')
    await expect(dialog(page)).toHaveCount(0)
    await pressRequest(page, 'יואב דהן')
    await page.goBack()
    await expect(dialog(page)).toHaveCount(0)
    await expect(board(page)).toBeVisible()
  })

  await test.step('a row it would cover comes up above it, and goes back', async () => {
    await page.setViewportSize({ width: 390, height: 640 })
    await openGantt(page)
    const last = row(page, 'איתי כהן')
    const before = await last.boundingBox()
    await pressRequest(page, 'איתי כהן')
    const [up, drawer] = [await last.boundingBox(), await sheet(page).boundingBox()]
    if (before === null || up === null || drawer === null) throw new Error('not drawn')
    expect(up.y + up.height).toBeLessThanOrEqual(drawer.y)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(REST_MS)
    expect(Math.abs(((await last.boundingBox())?.y ?? -999) - before.y)).toBeLessThanOrEqual(1)
  })

  await test.step('a decline closes it, asks nothing and can be taken back over the board; an approval says so there (D-529)', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openGantt(page)
    await pressRequest(page, 'יואב דהן')
    await dialog(page).getByRole('button', { name: he.leaves.reject, exact: true }).tap()
    await expect(sheet(page)).toHaveCount(0)
    await expect(page.getByText(he.today.rejected).first()).toBeVisible()
    await expect(page.getByRole('alertdialog').or(dialog(page))).toHaveCount(0)
    await page.getByRole('status').getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(row(page, 'יואב דהן').getByRole('button', { name: new RegExp(he.leaves.statusPending) })).toHaveCount(1)
    await pressRequest(page, 'יואב דהן')
    await dialog(page).getByRole('button', { name: he.leaves.approve, exact: true }).tap()
    await expect(page.getByText(he.today.approved).first()).toBeVisible()
    await expect(dialog(page)).toHaveCount(0)
    await expect(row(page, 'יואב דהן').getByRole('button', { name: new RegExp(he.leaves.statusPending) })).toHaveCount(0)
  })

  await test.step('an approved leave is changed in the same drawer', async () => {
    await row(page, 'יואב דהן').getByRole('button', { name: new RegExp(he.leaves.statusApproved) }).last().tap()
    await dialog(page).getByRole('button', { name: he.leaves.edit, exact: true }).tap()
    await expect(dialog(page)).toHaveCount(1)
    await expect(dialog(page).getByRole('button', { name: he.common.save, exact: true })).toBeVisible()
    await dialog(page).getByRole('button', { name: he.common.close }).tap()
    await expect(dialog(page)).toHaveCount(0)
  })

  await test.step('the unit\'s number on "היום" opens the calendar on today, and no drawer', async () => {
    await page.goto('/?tab=today')
    await waitForSettledScreen(page)
    await page.getByRole('main').getByRole('button', { name: new RegExp(`${he.today.present}$`) }).first().tap()
    await expect(page).toHaveURL(/view=calendar/)
    await expect(dialog(page)).toHaveCount(0)
    // The month, with today marked in it: it rises only for another day (D-518).
    await expect(page.getByRole('group', { name: he.engines.calendarLabel }).getByRole('button', { name: /היום/ })).toBeVisible()
  })
})
