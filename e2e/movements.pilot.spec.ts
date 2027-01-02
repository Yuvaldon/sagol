import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag } from './support/touch.ts'
import { expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The movements of a phone (D-517, D-519) with a platoon of 18 and a finger: only days with something on them, the lines
// that stay above their rows, and a row that opens in its place. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
/** Where a request stands, by its color (D-537): waits, settled, declined. */
const [YELLOW, GREEN, RED] = ['rgb(232, 142, 18)', 'rgb(15, 157, 111)', 'rgb(155, 44, 36)']

const list = (page: Page) => page.getByRole('region', { name: he.board.movements })
const day = (page: Page, date: string) => list(page).locator(`[data-movements="2026-${date}"]`)
const group = (page: Page, date: string, kind: 'waiting' | 'leaving' | 'returning' | 'declined') => day(page, date).locator(`[data-group="${kind}"]`)

async function openMovements(page: Page, on?: string) {
  await page.goto(`/?tab=board&view=list${on === undefined ? '' : `&day=2026-${on}`}`)
  await expect(day(page, '11-11')).toBeAttached()
  await waitForSettledScreen(page)
}

/** Where a day stands under the list's top, once still. */
async function under(page: Page, date: string) {
  await page.waitForTimeout(REST_MS)
  const [item, box] = [await day(page, date).boundingBox(), await list(page).boundingBox()]
  if (item === null || box === null) throw new Error('not drawn')
  // A day a hair above the line is on it, and not at minus zero.
  return Math.round(item.y - box.y) + 0
}

/** The sign of a row stands at its far end, and its stripe where it starts. */
async function signAcross(row: Locator) {
  const at = await row.evaluate((element) => {
    const [box, stripe, sign] = [element, element.querySelector('[data-stripe]'), element.querySelector('.swipe-end svg')].map((each) => each?.getBoundingClientRect())
    return box === undefined || stripe === undefined || sign === undefined ? null : { stripe: box.right - stripe.right, sign: sign.left - box.left }
  })
  if (at === null) throw new Error('no stripe or no sign')
  expect(at.stripe).toBeLessThanOrEqual(12)
  expect(at.sign).toBeLessThanOrEqual(12)
}

test.use({ actionTimeout: 8_000 })

test('the movements of a phone: days with something on them, lines that stay, and a row that opens in its place', async ({ page }) => {
  test.setTimeout(SETUP_MS + 300_000)
  await setUpPlatoon(page)

  await test.step('it opens on today, which shows also when nobody moves; the days between are left out', async () => {
    for (const [width, height] of [[360, 780], [390, 844], [430, 932]] as const) {
      await page.setViewportSize({ width, height })
      await openMovements(page)
      expect(await under(page, '11-11')).toBe(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
    }
    await expect(day(page, '11-11')).toContainText(he.board.noMovements)
    await expect(day(page, '11-09')).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('a request is listed on its first day alone, and never among who leaves', async () => {
    await expect(group(page, '11-12', 'waiting').locator('[data-request]')).toHaveCount(1)
    await expect(group(page, '11-13', 'waiting')).toHaveCount(0)
    await expect(group(page, '11-12', 'leaving')).toHaveCount(0)
  })

  await test.step('a day is one line with its signs on it, and a row has a stripe and its sign across from it (D-528, D-537)', async () => {
    await expect(day(page, '11-13').locator('[data-day-line]')).toHaveCount(1)
    const waits = group(page, '11-12', 'waiting')
    await expect(waits.locator('li svg.lucide-clock')).toHaveCount(1)
    await expect(waits.locator('li')).toContainText(he.board.waits)
    await expect(waits.locator('[data-stripe]')).toHaveCSS('background-color', YELLOW)
    await expect(group(page, '11-12', 'returning').locator('li svg.lucide-check')).toHaveCount(1)
    await expect(group(page, '11-12', 'returning').locator('[data-stripe]')).toHaveCSS('background-color', GREEN)
    for (const row of [waits.locator('li').first(), group(page, '11-12', 'returning').locator('li').first()]) await signAcross(row)
    const drawn = await day(page, '11-13').evaluate((element) => {
      const line = element.querySelector('[data-day-line]')?.getBoundingClientRect()
      const signs = [...element.querySelectorAll('h4 span:has(> svg)')].map((sign) => sign.getBoundingClientRect())
      const last = [...element.querySelectorAll('[data-group] > ul > li')].at(-1)?.getBoundingClientRect()
      if (line === undefined || last === undefined) return null
      return { off: signs.map((sign) => Math.abs(sign.left + sign.width / 2 - (line.left + line.width / 2))), under: Math.abs(last.bottom - line.bottom), beside: line.left - last.right }
    })
    if (drawn === null) throw new Error('no line')
    expect(drawn.off.length).toBeGreaterThan(0)
    for (const off of drawn.off) expect(off).toBeLessThanOrEqual(1)
    expect(drawn.under).toBeLessThanOrEqual(1)
    expect(drawn.beside).toBeGreaterThan(0)
  })

  await test.step('the words of a day go with its last row, so no day stands empty above the next (D-528)', async () => {
    const words = (date: string) => day(page, date).locator('h3 span').evaluate((element) => Number(getComputedStyle(element).opacity))
    const scrollTo = async (left: number) => {
      await day(page, '11-13').evaluate((element, px) => {
        const at = element.closest('[role=region]')
        if (at !== null) at.scrollTop += element.getBoundingClientRect().bottom - Number.parseFloat(getComputedStyle(element).paddingBottom) - at.getBoundingClientRect().top - 72 - px
      }, left)
      await page.waitForTimeout(REST_MS)
    }
    await scrollTo(60)
    expect(await words('11-13')).toBe(1)
    await scrollTo(10)
    expect(await words('11-13')).toBeLessThan(0.5)
    await openMovements(page)
    expect(await words('11-13')).toBe(1)
  })

  await test.step('whoever returns from an ordinary leave is one event that opens to its names', async () => {
    const event = group(page, '11-13', 'returning').getByRole('button').first()
    await expect(event).toHaveText(new RegExp(he.board.soldiers))
    await expect(event.locator('[data-stripe]')).toHaveCSS('background-color', GREEN)
    await event.tap()
    await page.waitForTimeout(REST_MS)
    await expect(event).toHaveAttribute('aria-expanded', 'true')
    expect(await group(page, '11-13', 'returning').locator('li li').count()).toBeGreaterThan(5)
    await event.tap()
  })

  await test.step('the day and its group stay above their rows as the list is scrolled by a finger', async () => {
    const box = await list(page).boundingBox()
    if (box === null) throw new Error('no list')
    await drag(page, { x: box.width / 2, y: box.y + 420 }, { x: box.width / 2, y: box.y + 180 }, { hold: 120 })
    await page.waitForTimeout(REST_MS)
    const line = await list(page).evaluate((element) => {
      const top = element.getBoundingClientRect().top
      const sections = [...element.querySelectorAll('[data-movements]')]
      const inSight = sections.find((section) => section.getBoundingClientRect().bottom > top + 40)
      return Math.round((inSight?.querySelector('h3')?.getBoundingClientRect().top ?? -999) - top)
    })
    expect(line).toBeLessThanOrEqual(1)
    expect(line).toBeGreaterThanOrEqual(-40)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('a request opens in its place, whole in sight, and is answered there', async () => {
    await openMovements(page, '11-12')
    const asked = group(page, '11-12', 'waiting').locator('[data-request]')
    await asked.tap()
    await page.waitForTimeout(REST_MS)
    await expect(asked).toHaveAttribute('aria-expanded', 'true')
    await expect(group(page, '11-12', 'waiting').getByRole('button', { name: he.leaves.reject, exact: true })).toBeInViewport({ ratio: 1 })
    await expectNoAxeViolations(page)
    await group(page, '11-12', 'waiting').getByRole('button', { name: he.leaves.approve, exact: true }).tap()
    // It stays where it was while it can be taken back, and then moves to who leaves (D-529).
    await expect(group(page, '11-12', 'waiting').locator('[data-answered]')).toHaveCount(1)
    await expect(group(page, '11-12', 'leaving')).toHaveCount(0)
    await expect(group(page, '11-12', 'leaving').locator('[data-request]')).toHaveCount(1, { timeout: 12_000 })
    await expect(group(page, '11-12', 'waiting')).toHaveCount(0)
  })

  await test.step('a declined request stays on the day it was to begin, last, red and with no line through it (D-537)', async () => {
    await openMovements(page, '11-14')
    await group(page, '11-14', 'waiting').locator('[data-request]').tap()
    await page.waitForTimeout(REST_MS)
    await group(page, '11-14', 'waiting').getByRole('button', { name: he.leaves.reject, exact: true }).tap()
    // While it can be taken back it stands where it waited, and there alone.
    await expect(group(page, '11-14', 'waiting').locator('[data-answered]')).toHaveCount(1)
    await expect(group(page, '11-14', 'declined')).toHaveCount(0)
    const declined = group(page, '11-14', 'declined')
    await expect(declined.locator('li')).toHaveCount(1, { timeout: 12_000 })
    await expect(group(page, '11-14', 'waiting')).toHaveCount(0)
    await expect(declined.locator('[data-stripe]')).toHaveCSS('background-color', RED)
    await expect(declined.locator('li')).toContainText(he.leaves.badgeRejected)
    expect(await declined.locator('li').evaluate((row) => [row, ...row.querySelectorAll('*')].some((each) => getComputedStyle(each).textDecorationLine.includes('line-through')))).toBe(false)
    expect(await day(page, '11-14').locator('[data-group]').evaluateAll((groups) => groups.at(-1)?.getAttribute('data-group'))).toBe('declined')
    await expectNoAxeViolations(page)
  })

  await test.step('the last row that opens comes up from behind the bar', async () => {
    await openMovements(page, '11-17')
    const asked = group(page, '11-17', 'waiting').locator('[data-request]')
    const start = await under(page, '11-17')
    const box = await list(page).boundingBox()
    if (box === null) throw new Error('no list')
    await drag(page, { x: box.width / 2, y: box.y + 200 }, { x: box.width / 2, y: box.y + 200 + 440 }, { hold: 120 })
    expect(await under(page, '11-17')).toBeGreaterThan(start + 200)
    await asked.tap()
    await page.waitForTimeout(REST_MS)
    await expect(group(page, '11-17', 'waiting').getByRole('button', { name: he.leaves.approve, exact: true })).toBeInViewport({ ratio: 1 })
  })

  await test.step('the small month brings a day to the top, and today comes back (D-559)', async () => {
    await page.getByRole('button', { name: new RegExp(`${he.board.jump}$`) }).tap()
    const jump = page.getByRole('dialog', { name: he.board.jump })
    await jump.getByRole('gridcell', { name: /13 בנובמבר/ }).tap()
    await expect(jump).toHaveCount(0)
    expect(await under(page, '11-13')).toBe(0)
    await page.getByRole('button', { name: new RegExp(`^${he.workspace.today}`) }).tap()
    expect(await under(page, '11-11')).toBe(0)
  })
})
