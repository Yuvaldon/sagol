import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NAMES, setUpPlatoon } from './support/platoon.ts'
import { expectNothingOfTheBrowser } from './support/browserMarks.ts'
import { expectEveryPressShown } from './support/press.ts'
import { capsule, navigation, openModule, openProfile, waitForSettledScreen } from './support/workspace.ts'

// A press shows on every control, on the shape that is drawn and never on a square around it (D-524, D-582), in the day's
// and in the night's colors, and nothing is drawn by the browser in the app's place (D-584). Sample data, tests only.

const main = (page: Page) => page.getByRole('main')
const day = (page: Page, date: string) => main(page).locator(`[data-day="${date}"]`)

test.use({ actionTimeout: 8_000 })

test('a press shows on every control, in its own shape', async ({ page }) => {
  test.setTimeout(240_000)
  await setUpPlatoon(page)
  await page.goto('/')
  await expect(capsule(page)).toBeVisible()
  await waitForSettledScreen(page)
  const look = async () => {
    await waitForSettledScreen(page)
    expect(await expectEveryPressShown(page)).toBeGreaterThan(2)
    await expectNothingOfTheBrowser(page)
  }

  await test.step('under a finger a day is lit in its round shape alone, and what is held selects nothing', async () => {
    const one = day(page, '2026-11-18')
    const box = await one.boundingBox()
    if (box === null) throw new Error('no day')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] })
    await expect(one).toHaveAttribute('data-pressed', 'true')
    await expect(one).toHaveCSS('background-image', 'none')
    await expect(one).toHaveCSS('-webkit-tap-highlight-color', 'rgba(0, 0, 0, 0)')
    await expect(one.locator('[data-press-shape]')).toHaveCSS('background-image', /^linear-gradient/)
    await page.waitForTimeout(800)
    expect(await page.evaluate(() => getSelection()?.toString())).toBe('')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.reload()
    await expect(capsule(page)).toBeVisible()
  })

  for (const colorScheme of ['light', 'dark'] as const) {
    await test.step(`every screen, ${colorScheme}`, async () => {
      await page.emulateMedia({ colorScheme })
      await look()
      await day(page, '2026-11-18').tap()
      await day(page, '2026-11-18').tap()
      await look()
      await page.keyboard.press('Escape')
      await capsule(page).tap()
      await expect(page.getByRole('dialog')).toBeVisible()
      await look()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await openProfile(page)
      await look()
      await page.keyboard.press('Escape')
      await navigation(page).getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap()
      await look()
      await main(page).getByRole('tab', { name: new RegExp(`^${he.screens.people}`) }).tap()
      await look()
      await main(page).getByRole('button', { name: new RegExp(NAMES[2] ?? '') }).tap()
      await look()
      await navigation(page).getByRole('button', { name: new RegExp(`^${he.workspace.board}`) }).tap()
      await waitForSettledScreen(page)
    })
  }

  await test.step('and the tools', async () => {
    await openModule(page, he.units.open)
    await look()
  })
})
