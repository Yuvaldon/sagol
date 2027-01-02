import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag, fingers } from './support/touch.ts'
import { expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// A phone on its side in the pilot's two screens (D-594), as its commander uses it. Sample data, tests only.

const SETUP_MS = 120_000
const SIDE = { width: 839, height: 412 }

const bar = (page: Page) => page.getByRole('navigation', { name: he.workspace.navigation })
const who = (page: Page) => page.getByRole('radiogroup', { name: he.screens.who })
const day = (page: Page, date: string) => page.getByRole('main').locator(`[data-day="${date}"]`).first()

async function boxOf(part: Locator) {
  const box = await part.boundingBox()
  if (box === null) throw new Error('nothing there')
  return box
}

async function hold(page: Page, date: string) {
  const at = await boxOf(day(page, date))
  await fingers(page, [[{ x: at.x + at.width / 2, y: at.y + at.height / 2 }]], { hold: 700 })
}

async function open(page: Page, view: string) {
  await page.goto(`/?tab=board&view=${view}`)
  await waitForSettledScreen(page)
}

test.use({ actionTimeout: 8_000 })

test('a phone on its side, in every view', async ({ page }) => {
  test.setTimeout(SETUP_MS + 120_000)
  await setUpPlatoon(page)
  await page.setViewportSize(SIDE)

  await test.step('the calendar is as high as the screen, and the rail holds its month, whose it is and the circle', async () => {
    await open(page, 'calendar')
    await expect(bar(page).getByRole('button')).toHaveCount(1)
    const [month, people, circle, first] = await Promise.all([boxOf(page.getByRole('button', { name: new RegExp(`${he.board.jump}$`) })), boxOf(who(page)), boxOf(bar(page)), boxOf(day(page, '2026-11-01'))])
    expect(month.y + month.height).toBeLessThan(people.y)
    expect(people.y + people.height).toBeLessThan(circle.y)
    // Nothing of the rail stands over a day.
    for (const part of [month, people, circle]) expect(part.x).toBeGreaterThanOrEqual(first.x + first.width)
    expect(first.y).toBeLessThan(40)
    await expectNoAxeViolations(page)
  })

  await test.step('the circle opens up the rail, its places apart from what they do, and never over whose calendar it is', async () => {
    const before = await boxOf(who(page))
    await bar(page).getByRole('button', { name: he.screens.openBar }).tap()
    await expect(bar(page).getByRole('button', { name: he.workspace.board, exact: true })).toBeFocused()
    await expectNoAxeViolations(page)
    const menu = await boxOf(bar(page))
    expect(await boxOf(who(page))).toEqual(before)
    expect(before.y + before.height).toBeLessThanOrEqual(menu.y)
    expect(menu.height).toBeGreaterThan(menu.width * 3)
    // In another month the way back to today is there too, and what is over the menu still stays.
    await page.goto('/?tab=board&view=calendar&day=2026-12-16')
    await waitForSettledScreen(page)
    await bar(page).getByRole('button', { name: he.screens.openBar }).tap()
    await expect(bar(page).getByRole('button')).toHaveCount(5)
    const longest = await boxOf(bar(page))
    expect((await boxOf(who(page))).y).toBe(before.y)
    expect(before.y + before.height).toBeLessThanOrEqual(longest.y)
    await bar(page).getByRole('button', { name: new RegExp(`^${he.workspace.today}`) }).tap()
    await expect(bar(page).getByRole('button')).toHaveCount(1)
  })

  await test.step('once days were marked a plus stands over the circle, and the open menu holds it instead', async () => {
    const adds = bar(page).getByRole('button', { name: new RegExp(`^${he.screens.addOn}`) })
    await hold(page, '2026-11-17')
    await expect(adds).toHaveCount(0)
    await day(page, '2026-11-19').tap()
    await expect(adds).toHaveCount(1)
    await expect(bar(page).getByRole('button')).toHaveCount(2)
    await expectNoAxeViolations(page)
    await bar(page).getByRole('button', { name: he.screens.openBar }).tap()
    await expect(adds).toHaveCount(1)
    await adds.tap()
    await expect(page.getByRole('dialog', { name: he.leaves.new }).getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) })).toContainText('19')
    await page.keyboard.press('Escape')
  })

  await test.step('the movements have the same rail, and the timeline its names instead of whose it is', async () => {
    await open(page, 'list')
    await expect(bar(page).getByRole('button')).toHaveCount(1)
    await expect(who(page)).toBeVisible()
    expect((await boxOf(page.getByRole('region', { name: he.board.movements }))).height).toBe(SIDE.height)
    await expectNoAxeViolations(page)
    await open(page, 'timeline')
    await expect(bar(page).getByRole('button')).toHaveCount(1)
    await expect(who(page)).toHaveCount(0)
  })

  await test.step("one's own calendar and one soldier's keep the way back to everyone's in the rail", async () => {
    await open(page, 'calendar')
    await who(page).getByRole('radio', { name: he.screens.whoMe }).tap()
    await expect(who(page).getByRole('radio', { name: he.screens.whoMe })).toBeChecked()
    await waitForSettledScreen(page)
    await bar(page).getByRole('button', { name: he.screens.openBar }).tap()
    await expect(bar(page).getByRole('button')).toHaveCount(3)
    await expectNoAxeViolations(page)
  })

  await test.step('on its side the board stands alone until the X; the options bring that back, and so does the next turn (D-595)', async () => {
    const exit = page.getByRole('button', { name: he.workspace.focusExit, exact: true })
    const profile = page.getByRole('button', { name: he.screens.profile, exact: true })
    const options = page.getByRole('button', { name: new RegExp(`^${he.board.options}`) })
    const focus = page.getByRole('dialog', { name: he.board.options }).getByRole('button', { name: he.board.focus })
    await who(page).getByRole('radio', { name: he.screens.whoAll }).tap()
    await open(page, 'calendar')
    const at = await boxOf(exit)
    expect(at.x).toBeLessThan(SIDE.width / 2)
    await exit.tap()
    await expect(exit).toHaveCount(0)
    await expect(profile).toBeVisible()
    await expect(page.getByRole('region', { name: he.board.dayPanel })).toBeVisible()
    await expectNoAxeViolations(page)
    await options.tap()
    await focus.tap()
    await expect(exit).toBeFocused()
    await exit.tap()
    await expect(profile).toBeVisible()

    const upright = { width: SIDE.height, height: SIDE.width }
    await page.setViewportSize(upright)
    await waitForSettledScreen(page)
    await expect(exit).toHaveCount(0)
    await page.setViewportSize(SIDE)
    await waitForSettledScreen(page)
    await expect(exit).toBeVisible()
    await page.setViewportSize(upright)
    await waitForSettledScreen(page)

    // Upright it is there only once it is asked for, in every view, and the X is all that is left beside the board.
    for (const view of ['calendar', 'timeline', 'list']) {
      await open(page, view)
      await expect(exit).toHaveCount(0)
      await options.tap()
      await focus.tap()
      await expect(exit).toBeFocused()
      await expect(profile).toHaveCount(0)
      await expect(bar(page)).toHaveCount(0)
      const upon = await boxOf(exit)
      expect([upon.x, upright.height - upon.y]).toEqual([at.x, SIDE.height - at.y])
      await expectNoAxeViolations(page)
      await exit.tap()
      await expect(bar(page)).toBeVisible()
    }
  })

  await test.step('the day opened on the timeline shares the screen with it, by an edge a finger moves (D-596)', async () => {
    const sheet = page.getByRole('region', { name: he.board.dayPanel })
    const edge = page.getByRole('separator', { name: he.board.split })
    const board = page.getByRole('region', { name: he.timeline.label })
    const date = page.getByRole('group', { name: he.board.days }).getByRole('button', { name: /12 בנובמבר/ })
    const middle = async (part: Locator) => {
      const box = await boxOf(part)
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    const shown = async () => {
      await open(page, 'timeline')
      await date.tap()
      await date.tap()
      await expect(sheet).toBeVisible()
      await waitForSettledScreen(page)
    }
    const share = async () => Number(await edge.getAttribute('aria-valuenow'))

    // Upright: four tenths at the foot, then as much as a finger leaves it; its end closes it.
    await shown()
    expect(await share()).toBe(40)
    await expectNoAxeViolations(page)
    const from = await middle(edge)
    await drag(page, from, { x: from.x, y: from.y + 90 }, { hold: 150 })
    await expect.poll(share).toBeLessThan(32)
    const low = await share()
    expect(Math.abs((await middle(edge)).y - from.y - 90)).toBeLessThan(4)
    await board.evaluate((element) => { element.scrollTo({ top: element.scrollHeight }) })
    const last = await boxOf(board.getByRole('listitem').last())
    expect(last.y + last.height).toBeLessThanOrEqual((await boxOf(sheet)).y + 1)
    const at = await middle(edge)
    await drag(page, at, { x: at.x, y: 120 }, { hold: 150 })
    await expect(edge).toHaveCount(0)
    await expect(date).toBeInViewport()
    await page.keyboard.press('Escape')
    await shown()
    const closing = await middle(edge)
    await drag(page, closing, { x: closing.x, y: SIDE.width - 20 }, { hold: 150 })
    await expect(sheet).toHaveCount(0)
    expect(low).toBeGreaterThanOrEqual(20)

    // On its side: about a third beside the days, which fill what is left of the screen.
    await page.setViewportSize(SIDE)
    await shown()
    expect(await share()).toBe(35)
    expect((await boxOf(sheet)).width / SIDE.width).toBeCloseTo(0.35, 1)
    const side = await middle(edge)
    await drag(page, side, { x: side.x + 100, y: side.y }, { hold: 150 })
    await expect.poll(share).toBeGreaterThan(44)
    const [rows, beside] = [await boxOf(board), await boxOf(sheet)]
    expect(Math.abs(rows.x - beside.x - beside.width)).toBeLessThanOrEqual(1)
    await edge.focus()
    await page.keyboard.press('ArrowLeft')
    await expect.poll(share).toBeLessThan(44)
    await expectNoAxeViolations(page)
    const end = await middle(edge)
    await drag(page, end, { x: 20, y: end.y }, { hold: 150 })
    await expect(sheet).toHaveCount(0)
  })
})
