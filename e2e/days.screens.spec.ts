import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag } from './support/touch.ts'
import { capsule, expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The day under a board and the days beside it, by a real finger (D-590): it follows one to one, goes one way at a time, leaves a
// row its own swipe, and goes on over the end of a month. Sample data, tests only.

const SETUP_MS = 120_000
const panel = (page: Page) => page.getByRole('region', { name: he.board.dayPanel })
const name = (page: Page) => panel(page).getByRole('heading', { level: 3 })
const beside = (page: Page) => page.locator('[data-day-beside]')
const cell = (page: Page, day: string) => page.getByRole('main').locator(`[data-day="${day}"]`).first()

/** An address on a day, once its day is there. */
async function open(page: Page, address: string, day: number) {
  await page.goto(address)
  await expect(name(page)).toHaveText(new RegExp(`^${String(day)}`))
  await waitForSettledScreen(page)
}

async function middleOf(at: Locator) {
  const box = await at.boundingBox()
  if (box === null) throw new Error('nothing there')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, top: box.y }
}

/** How near the screen's sides a finger starts and ends. */
const SIDE_PX = 30

/** From the middle of something, `dx` sideways and let go slowly, all of it on the screen. */
async function push(page: Page, at: Locator, dx: number) {
  const { x, y } = await middleOf(at)
  const width = page.viewportSize()?.width ?? 0
  const reach = Math.abs(dx) / 2
  const from = Math.min(width - SIDE_PX - reach, Math.max(SIDE_PX + reach, x)) - dx / 2
  await drag(page, { x: from, y }, { x: from + dx, y }, { hold: 120 })
  await waitForSettledScreen(page)
}

const touch = (session: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })

test.use({ actionTimeout: 8_000 })

test('a finger goes from day to day, under the calendar and under the timeline', async ({ page }) => {
  test.setTimeout(SETUP_MS + 120_000)
  await setUpPlatoon(page)
  await open(page, '/?view=calendar&day=2026-11-12', 12)

  await test.step('the day that comes next stands beside this one, already written, and nothing moves up or down', async () => {
    const { x, y, top } = await middleOf(name(page))
    const session = await page.context().newCDPSession(page)
    // Clear of the switch across from the day's name, which keeps its own finger.
    await touch(session, 'touchStart', 150, y)
    // Once it went sideways, going down with it changes nothing.
    for (const [at, down] of [[162, 0], [200, 20], [250, 40], [300, 40]] as const) await touch(session, 'touchMove', at, y + down)
    await expect(page.locator('[data-day-beside="1"]')).toContainText('13')
    await expect(page.locator('[data-day-beside="1"]')).toBeInViewport()
    const now = await middleOf(name(page))
    expect(now.x - x).toBeGreaterThan(130)
    expect(Math.abs(now.top - top)).toBeLessThan(2)
    await page.waitForTimeout(200)
    await touch(session, 'touchEnd')
    await session.detach()
    await waitForSettledScreen(page)
    await expect(name(page)).toHaveText(/^13/)
    await expect(beside(page)).toHaveCount(0)
    await expect(cell(page, '2026-11-13')).toHaveAttribute('aria-pressed', 'true')
    await expect(capsule(page)).toContainText('13')
    await expectNoAxeViolations(page)
  })

  await test.step('a little goes back, and a finger that went up first never turns the day', async () => {
    await push(page, name(page), 40)
    await expect(name(page)).toHaveText(/^13/)
    const { x, y } = await middleOf(name(page))
    const session = await page.context().newCDPSession(page)
    await touch(session, 'touchStart', x, y)
    for (const up of [4, 10, 40, 90]) await touch(session, 'touchMove', x, y - up)
    for (const side of [40, 120, 200]) await touch(session, 'touchMove', x - side, y - 90)
    await expect(beside(page)).toHaveCount(0)
    await touch(session, 'touchEnd')
    await session.detach()
    await waitForSettledScreen(page)
    await expect(name(page)).toHaveText(/^13/)
  })

  await test.step('a request that waits keeps its own swipe to the right, and gives the other way to the day', async () => {
    await open(page, '/?view=calendar&day=2026-11-12', 12)
    const waiting = panel(page).locator('[data-swipes]')
    await expect(waiting).toHaveCount(1)
    await push(page, waiting, 120)
    await expect(name(page)).toHaveText(/^12/)
    await expect(waiting).toHaveAttribute('data-swipes', 'open')
    // While it stands open both ways are its own: the same finger back closes it.
    await push(page, waiting.locator('[data-request]'), -120)
    await expect(name(page)).toHaveText(/^12/)
    await expect(waiting).toHaveAttribute('data-swipes', 'closed')
    await push(page, waiting, -200)
    await expect(name(page)).toHaveText(/^11/)
  })

  await test.step('it starts on any other row, and not on the switch to the report', async () => {
    await push(page, panel(page).getByRole('radiogroup', { name: he.screens.shows }), 200)
    await expect(name(page)).toHaveText(/^11/)
    await push(page, panel(page).locator('[data-request]').first(), 200)
    await expect(name(page)).toHaveText(/^12/)
  })

  await test.step('the whole day goes on over the end of the month, as high as it stood, and the month follows', async () => {
    await open(page, '/?view=calendar&day=2026-11-30', 30)
    const half = (await middleOf(name(page))).top
    await name(page).getByRole('button').tap()
    const risen = name(page).getByRole('button')
    await expect(risen).toHaveAttribute('aria-expanded', 'true')
    // All the weeks but its own are over the top.
    await expect.poll(async () => half - (await middleOf(name(page))).top).toBeGreaterThan(190)
    const whole = await middleOf(name(page))
    await push(page, name(page), 200)
    await expect(name(page)).toHaveText(/^1/)
    await expect(name(page)).toContainText(/דצמבר/)
    await expect(risen).toHaveAttribute('aria-expanded', 'true')
    expect(Math.abs((await middleOf(name(page))).top - whole.top)).toBeLessThan(2)
    await expect(page.getByRole('heading', { level: 2, name: /^דצמבר/ })).toBeAttached()
    await push(page, name(page), -200)
    await expect(name(page)).toContainText(/נובמבר/)
    await expect(page.getByRole('heading', { level: 2, name: /^נובמבר/ })).toBeAttached()
  })

  await test.step('over the end of a month the month comes in with the day, and the day goes down a row with it and not after it (D-591)', async () => {
    await open(page, '/?view=calendar&day=2026-12-31', 31)
    const start = await middleOf(name(page))
    const width = page.viewportSize()?.width ?? 0
    const session = await page.context().newCDPSession(page)
    const month = page.locator('[data-month-beside="1"]')
    await touch(session, 'touchStart', 20, start.y)
    for (let x = 30; x <= 20 + width / 2; x += 20) await touch(session, 'touchMove', x, start.y)
    await touch(session, 'touchMove', 20 + width / 2, start.y)
    // Half a day in is half a month in, and half a row down: January has six weeks, and December five.
    await expect(month).toBeInViewport()
    await expect.poll(async () => (await middleOf(name(page))).top - start.top).toBeGreaterThan(20)
    const half = await middleOf(name(page))
    expect(half.top - start.top).toBeLessThan(28)
    const inMonth = month.locator('[data-day="2027-01-12"]')
    const coming = await middleOf(inMonth)
    await page.waitForTimeout(200)
    await touch(session, 'touchEnd')
    await session.detach()
    await waitForSettledScreen(page)
    await expect(name(page)).toHaveText(/^1/)
    await expect(month).toHaveCount(0)
    const landed = await middleOf(cell(page, '2027-01-12'))
    expect(Math.abs(landed.x - coming.x - width / 2)).toBeLessThan(3)
    expect(Math.abs(landed.y - coming.y)).toBeLessThan(1)
    expect(Math.abs((await middleOf(name(page))).top - start.top - 48)).toBeLessThan(2)
    await push(page, name(page), -200)
    await expect(name(page)).toHaveText(/^31/)
    expect(Math.abs((await middleOf(name(page))).top - start.top)).toBeLessThan(2)
  })

  await test.step('the report of the next day is there as it comes', async () => {
    await open(page, '/?view=calendar&day=2026-11-12', 12)
    await panel(page).getByRole('radio', { name: he.screens.report }).tap()
    await waitForSettledScreen(page)
    await push(page, name(page), 200)
    await expect(name(page)).toHaveText(/^13/)
    await expect(panel(page).locator('[data-group]').first()).toBeVisible()
  })

  await test.step('under the timeline the mark goes with the day, and the board moves only once the day left it', async () => {
    await page.goto('/?view=timeline')
    await waitForSettledScreen(page)
    const date = (day: RegExp) => page.getByRole('group', { name: he.board.days }).getByRole('button', { name: day })
    for (let press = 0; press < 2; press += 1) await date(/20 בנובמבר/).tap()
    await waitForSettledScreen(page)
    await expect(name(page)).toHaveText(/^20/)
    const before = await middleOf(date(/20 בנובמבר/))
    await push(page, name(page), 200)
    await expect(name(page)).toHaveText(/^21/)
    await expect(date(/21 בנובמבר/)).toHaveAttribute('aria-pressed', 'true')
    expect(Math.abs((await middleOf(date(/20 בנובמבר/))).x - before.x)).toBeLessThan(1)
    await push(page, name(page), 200)
    await expect(name(page)).toHaveText(/^22/)
    await expect(date(/22 בנובמבר/)).toBeInViewport()
    await expectNoAxeViolations(page)
  })
})
