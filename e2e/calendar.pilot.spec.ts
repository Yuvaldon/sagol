import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag } from './support/touch.ts'
import { expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The calendar of a phone (D-517, D-518) with a platoon of 18 and a finger: the month, the day that rises from it by a
// press and by a drag, and a row that opens in its place and raises the day with it. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
/** A movement of the day is over by then. */
const REST_MS = 700

const month = (page: Page) => page.getByRole('group', { name: he.engines.calendarLabel })
const cell = (page: Page, day: string) => month(page).locator(`[data-day="2026-${day}"]`)
const dayPart = (page: Page) => page.locator('section', { has: page.getByRole('heading', { level: 3 }) })
const title = (page: Page) => dayPart(page).getByRole('heading', { level: 3 }).getByRole('button')
const group = (page: Page, kind: 'waiting' | 'leaving' | 'returning') => dayPart(page).locator(`[data-group="${kind}"]`)
const row = (page: Page, name: string) => dayPart(page).getByRole('button', { name: new RegExp(`^${name}`) })

async function openCalendar(page: Page, day?: string) {
  await page.goto(`/?tab=board&view=calendar${day === undefined ? '' : `&day=2026-${day}`}`)
  await expect(cell(page, '11-11')).toBeVisible()
  await waitForSettledScreen(page)
}

/** Where the day's top and the lines of the month stand, once still. */
async function standing(page: Page) {
  await page.waitForTimeout(REST_MS)
  return page.evaluate(() => {
    const region = document.querySelector<HTMLElement>('.cal-day')
    const weeks = [...document.querySelectorAll('.cal-week')].map((week) => week.getBoundingClientRect())
    if (region === null || region.parentElement === null) throw new Error('no day')
    const box = region.parentElement.getBoundingClientRect()
    return {
      day: Math.round(region.getBoundingClientRect().top - box.top),
      height: Math.round(box.height),
      week: Math.round(weeks[0]?.height ?? 0),
      sideways: document.documentElement.scrollWidth > window.innerWidth,
    }
  })
}

const HALF = 5 * 40 + 6
const WHOLE = 40 + 6

async function pushFrom(page: Page, from: { readonly x: number; readonly y: number }, by: number) {
  await drag(page, from, { x: from.x, y: from.y + by }, { hold: 120 })
}

test.use({ actionTimeout: 8_000 })

test('the calendar of a phone: the month, the day that rises from it, and a row that opens in its place', async ({ page }) => {
  test.setTimeout(SETUP_MS + 300_000)
  await setUpPlatoon(page)

  await test.step('the month fills the room and names who is away for a reason; an ordinary leave is not drawn', async () => {
    for (const [width, height] of [[360, 780], [390, 844], [430, 932]] as const) {
      await page.setViewportSize({ width, height })
      await openCalendar(page)
      const at = await standing(page)
      expect(at.day).toBe(at.height)
      expect(at.week).toBeGreaterThan(80)
      expect(at.sideways).toBe(false)
    }
    await expect(cell(page, '11-14')).toHaveAccessibleName(new RegExp(he.board.waits))
    await expect(cell(page, '11-23')).toHaveAccessibleName(/^[^,]*,[^,]*$|^[^,]*$/)
    await expectNoAxeViolations(page)
  })

  await test.step('a press on a day raises it to half a screen; another day only changes it; the same one goes back', async () => {
    await cell(page, '11-08').tap()
    expect(await standing(page)).toMatchObject({ day: HALF, week: 40 })
    // The ordinary leaves of the day are one event that opens to its names, and touching leaves are one absence.
    await expect(group(page, 'leaving').getByRole('button')).toHaveCount(1)
    await expect(group(page, 'waiting')).toHaveCount(0)
    await cell(page, '11-13').tap()
    await expect(group(page, 'returning')).toBeVisible()
    await expect(row(page, 'רועי דהן')).toHaveCount(0)
    expect((await standing(page)).day).toBe(HALF)
    await expectNoAxeViolations(page)
    await cell(page, '11-13').tap()
    const at = await standing(page)
    expect(at.day).toBe(at.height)
  })

  await test.step('a finger raises the day from the month, on to the whole day, and back down; the end of a drag presses nothing', async () => {
    const box = await month(page).boundingBox()
    if (box === null) throw new Error('no month')
    const x = box.x + box.width / 2
    await pushFrom(page, { x, y: box.y + box.height * 0.8 }, -330)
    expect((await standing(page)).day).toBe(HALF)
    await expect(cell(page, '11-11')).toHaveAttribute('aria-pressed', 'true')
    const grip = await title(page).boundingBox()
    if (grip === null) throw new Error('no title')
    await pushFrom(page, { x, y: grip.y + grip.height / 2 }, -120)
    expect((await standing(page)).day).toBe(WHOLE)
    const top = await title(page).boundingBox()
    if (top === null) throw new Error('no title')
    await pushFrom(page, { x, y: top.y + top.height / 2 }, 130)
    expect((await standing(page)).day).toBe(HALF)
  })

  await test.step('the title raises and lowers the day with no gesture', async () => {
    await title(page).tap()
    expect((await standing(page)).day).toBe(WHOLE)
    await title(page).tap()
    expect((await standing(page)).day).toBe(HALF)
  })

  await test.step('a request opens in its place, the day rises with it, and closing it goes back', async () => {
    await cell(page, '11-14').tap()
    await standing(page)
    const asked = group(page, 'waiting').getByRole('button').first()
    await asked.tap()
    expect((await standing(page)).day).toBe(WHOLE)
    await expect(asked).toHaveAttribute('aria-expanded', 'true')
    await expect(group(page, 'waiting').getByRole('button', { name: he.leaves.approve, exact: true })).toBeInViewport({ ratio: 1 })
    await expectNoAxeViolations(page)
    await asked.tap()
    expect((await standing(page)).day).toBe(HALF)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('an answer given in the row stays in its place for a few seconds, and the day goes back once it leaves (D-529)', async () => {
    const waiting = group(page, 'waiting').locator('[data-request]')
    const before = await waiting.count()
    await waiting.first().tap()
    await standing(page)
    await group(page, 'waiting').getByRole('button', { name: he.leaves.approve, exact: true }).tap()
    await expect(waiting).toHaveCount(before - 1)
    const answered = group(page, 'waiting').locator('[data-answered]')
    await expect(answered.getByRole('button', { name: he.common.cancel, exact: true })).toBeInViewport({ ratio: 1 })
    expect((await standing(page)).day).toBe(WHOLE)
    await expect(answered).toHaveCount(0, { timeout: 12_000 })
    expect((await standing(page)).day).toBe(HALF)
  })

  await test.step('the phone’s back sends the day down, and the month stays the one in sight', async () => {
    await page.goBack()
    const at = await standing(page)
    expect(at.day).toBe(at.height)
    await cell(page, '11-26').tap()
    expect((await standing(page)).day).toBe(HALF)
    await page.keyboard.press('Escape')
    expect((await standing(page)).day).toBe(at.height)
  })

  await test.step('someone present starts a leave on that day', async () => {
    await cell(page, '11-24').tap()
    await dayPart(page).getByRole('button', { name: he.board.present, exact: true }).tap()
    expect((await standing(page)).day).toBe(WHOLE)
    await dayPart(page).locator('ul').last().getByRole('button').first().tap()
    await expect(page.getByRole('heading', { name: he.leaves.newTitle })).toBeVisible()
    await page.getByRole('dialog').getByRole('button', { name: he.common.close }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('the month’s name opens the year, and a month of it is pressed whole', async () => {
    await page.getByRole('button', { name: new RegExp(he.board.jump) }).tap()
    await expectNoAxeViolations(page)
    await page.getByRole('region', { name: he.board.jump }).getByRole('button', { name: /דצמבר 2026/ }).tap()
    await expect(cell(page, '12-15')).toBeVisible()
    const at = await standing(page)
    expect(at.day).toBe(at.height)
    await cell(page, '12-15').tap()
    expect((await standing(page)).day).toBe(HALF)
    await page.goBack()
    expect((await standing(page)).day).toBe(at.height)
    await expect(cell(page, '12-15')).toBeVisible()
  })
})
