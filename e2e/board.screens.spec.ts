import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag, fingers } from './support/touch.ts'
import { capsule, expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The board of the pilot's two screens on a phone, as its commander uses it. Sample data, tests only.

const SETUP_MS = 120_000

const back = (page: Page) => page.getByRole('button', { name: `${he.workspace.today} 11`, exact: true })
const options = (page: Page) => page.getByRole('button', { name: new RegExp(`^${he.board.options}`) })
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

  await test.step('a day that is held begins a range, and the next one pressed ends it; until then nothing is written (D-560)', async () => {
    const day = (date: string) => page.getByRole('main').locator(`[data-day="${date}"]`)
    const hold = async (date: string) => {
      const at = await day(date).boundingBox()
      if (at === null) throw new Error('no day')
      await fingers(page, [[{ x: at.x + at.width / 2, y: at.y + at.height / 2 }]], { hold: 700 })
    }
    await hold('2026-11-17')
    await expect(day('2026-11-17').locator('[data-waits]')).toHaveCount(1)
    await expect(capsule(page)).toContainText('17 בנוב')
    await expectNoAxeViolations(page)
    await day('2026-11-19').tap()
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(3)
    await expect(capsule(page)).toContainText(`17 ${he.request.until} 19 בנוב`)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // The form takes both days.
    await capsule(page).tap()
    const form = page.getByRole('dialog', { name: he.leaves.new })
    await expect(form.getByRole('button', { name: new RegExp(`^${he.request.firstDay}`) })).toContainText('17')
    await expect(form.getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) })).toContainText('19')
    await page.keyboard.press('Escape')
    await expect(form).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(1)
  })

  await test.step('the options are ready made choices, and what is chosen stands under the head until it is pressed (D-558)', async () => {
    await page.goto('/')
    const requests = page.getByRole('main').locator('[data-event]')
    const all = await requests.count()
    const row = (name: string) => page.getByRole('dialog', { name: he.board.options }).getByRole('button', { name: new RegExp(`^${name}`) })
    await options(page).tap()
    await expect(row(he.board.filter)).toHaveCount(0)
    await expect(row(he.board.sort)).toHaveCount(0)
    await row(he.board.presence).tap()
    await expectNoAxeViolations(page)
    await page.getByRole('dialog', { name: he.board.options }).locator('label').filter({ hasText: he.board.awayToday }).tap()
    await page.keyboard.press('Escape')
    const chosen = page.getByRole('group', { name: he.board.conditionsLabel })
    await expect(chosen.getByRole('button')).toHaveText([he.board.awayToday])
    await expect.poll(() => requests.count()).toBeLessThan(all)
    await expectNoAxeViolations(page)
    await show(page, he.workspace.views.timeline)
    await expect(chosen.getByRole('button')).toHaveText([he.board.awayToday])
    await options(page).tap()
    await expect(row(he.board.sort)).toHaveCount(1)
    await page.keyboard.press('Escape')
    await chosen.getByRole('button').tap()
    await expect(chosen).toHaveCount(0)
  })

  await test.step('the month of the movements opens the small one, a day there comes to the top, and a request follows it (D-559)', async () => {
    await show(page, he.workspace.views.list)
    await month(page).tap()
    await page.getByRole('dialog', { name: he.board.jump }).getByRole('gridcell', { name: /22 בנובמבר/ }).or(page.getByRole('dialog', { name: he.board.jump }).getByRole('button', { name: /22 בנובמבר/ })).first().tap()
    await expect(page.getByRole('dialog', { name: he.board.jump })).toHaveCount(0)
    await expect(capsule(page)).toContainText('22 בנוב')
    await expectNoAxeViolations(page)
  })
})
