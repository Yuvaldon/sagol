import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The board of the pilot's two screens on a phone, as its commander uses it. Sample data, tests only.

const SETUP_MS = 120_000

const back = (page: Page) => page.getByRole('button', { name: `${he.workspace.today} 11`, exact: true })
const options = (page: Page) => page.getByRole('button', { name: he.board.options, exact: true })
const month = (page: Page) => page.getByRole('button', { name: new RegExp(`${he.board.jump}$`) })

async function show(page: Page, view: string) {
  await options(page).tap()
  // The input of a choice is out of sight, and its words are what a finger finds.
  await page.getByRole('radiogroup', { name: he.workspace.view, exact: true }).locator('label').filter({ hasText: view }).tap()
  await waitForSettledScreen(page)
}

async function left(page: Page, name: 'options' | 'month') {
  const box = await (name === 'options' ? options(page) : month(page)).boundingBox()
  if (box === null) throw new Error(`no ${name}`)
  return Math.round(box.x)
}

test.use({ actionTimeout: 8_000 })

test('the board of a commander, in every view', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await page.goto('/')
  await waitForSettledScreen(page)

  await test.step('the options stand before the month in every view, and the way back to today is there only once today is not (D-552)', async () => {
    const at = await left(page, 'options')
    for (const view of [he.workspace.views.timeline, he.workspace.views.list, he.workspace.views.calendar]) {
      await show(page, view)
      expect(await left(page, 'options')).toBe(at)
      expect(await left(page, 'month')).toBeLessThan(at)
      await expect(back(page)).toHaveCount(0)
    }
    await expectNoAxeViolations(page)
  })

  await test.step('in another month it comes, and nothing beside it moves; it goes with the press, and the keyboard with it', async () => {
    const who = page.getByRole('radiogroup', { name: he.screens.who })
    const profile = page.getByRole('button', { name: he.screens.profile, exact: true })
    const places = async () => Promise.all([who, profile].map((part) => part.boundingBox()))
    const before = await places()
    await month(page).tap()
    await page.getByRole('region', { name: he.board.jump }).getByRole('button', { name: /אוקטובר 2026/ }).tap()
    await expect(back(page)).toBeVisible()
    await waitForSettledScreen(page)
    expect(await places()).toEqual(before)
    await expectNoAxeViolations(page)
    await back(page).focus()
    await page.keyboard.press('Enter')
    await expect(back(page)).toHaveCount(0)
    await expect(options(page)).toBeFocused()
  })
})
