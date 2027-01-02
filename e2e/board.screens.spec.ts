import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag, fingers } from './support/touch.ts'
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

  await test.step('the month follows a finger sideways, with the next one beside it, and lands on one of them (D-556)', async () => {
    const day = (date: string) => page.getByRole('main').locator(`[data-day="${date}"]`)
    const at = await day('2026-11-18').first().boundingBox()
    if (at === null) throw new Error('no day')
    const y = at.y + at.height / 2
    const title = (name: RegExp) => expect(page.getByRole('heading', { level: 2, name })).toBeAttached()
    await title(/^נובמבר/)

    // A little and slowly: it goes back, and nothing was chosen on the way.
    await drag(page, { x: 200, y }, { x: 260, y }, { hold: 200 })
    await waitForSettledScreen(page)
    await title(/^נובמבר/)
    await expect(page.locator('[data-month-beside]')).toHaveCount(0)
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(0)

    // Halfway, the month that comes next stands beside this one, already written.
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
    await touch('touchStart', 60)
    for (const x of [90, 140, 200, 260]) await touch('touchMove', x)
    const coming = page.locator('[data-month-beside="1"]')
    await expect(coming.locator('[data-day="2026-12-09"]')).toBeInViewport()
    await page.waitForTimeout(200)
    await touch('touchEnd')
    await session.detach()
    await title(/^דצמבר/)
    await waitForSettledScreen(page)
    await expect(back(page)).toBeVisible()

    // Two quick ones, the second while the first still lands: two months back.
    for (let turn = 0; turn < 2; turn += 1) await fingers(page, [300, 250, 190, 130].map((x) => [{ x, y }]))
    await title(/^אוקטובר/)
    await waitForSettledScreen(page)
    await back(page).tap()
    await title(/^נובמבר/)
  })
})
