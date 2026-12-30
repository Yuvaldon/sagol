import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { drawer } from './support/leaves.ts'
import { SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, navigation, openTab, signOut, waitForSettledScreen } from './support/workspace.ts'

// "אני" of a soldier (D-533), with a platoon of 18: one page, their round as a calendar in the language of the board, and days
// marked in it that the action circle carries into a request. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
const main = (page: Page) => page.getByRole('main')
const round = (page: Page) => main(page).getByRole('region', { name: he.me.myRotation })
const requests = (page: Page) => main(page).getByRole('region', { name: he.me.myRequests })
const day = (page: Page, name: string) => round(page).getByRole('button', { name: new RegExp(`${name.replace('.', String.raw`\.`)},`) })
const kinds = (page: Page) => round(page).locator('[data-kind]').evaluateAll((days) => days.map((one) => one.getAttribute('data-kind')))
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)

test.use({ actionTimeout: 8_000 })

/** What a date field read aloud leaves the page after a few seconds, and only then is the page itself checked. */
async function expectNoViolationsOnceQuiet(page: Page) {
  await expect(page.locator('[data-live-announcer] [role="img"]')).toHaveCount(0, { timeout: 15_000 })
  await expectNoAxeViolations(page)
}

test('"אני" of a soldier: one page, the round as a calendar, and days marked for a request', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page)
  await openTab(page, 'me')
  await waitForSettledScreen(page)
  const nav = navigation(page)
  const wholeBar = async () => expect(nav).toHaveAttribute('data-folded', 'false')

  await test.step('one page: who they are, the round, every request, and at its foot what is theirs to set', async () => {
    await expect(page.getByRole('heading', { level: 1, name: `${SOLDIER.first} ${SOLDIER.last}` })).toBeVisible()
    await expect(requests(page).getByRole('listitem')).toHaveCount(1)
    await expect(main(page).getByRole('radiogroup', { name: he.account.appearance })).toBeVisible()
    await expect(main(page).getByRole('button', { name: he.account.signOut, exact: true })).toBeVisible()
    await expect(main(page).getByRole('button', { name: he.me.preferences, exact: true })).toHaveCount(0)
    await expectNoViolationsOnceQuiet(page)
  })

  await test.step('two weeks from this one: at home by the round, her own leave, then present', async () => {
    expect(await kinds(page)).toEqual([...Array.from({ length: 6 }, () => 'home'), 'away', 'away', ...Array.from({ length: 6 }, () => 'present')])
    await expect(round(page).locator('[aria-current="date"]')).toHaveCount(1)
  })

  await test.step('a press on her own leave opens its row below, and no drawer', async () => {
    await day(page, 'שבת 14.11').tap()
    await page.waitForTimeout(REST_MS)
    await expect(requests(page).locator('[data-request][aria-expanded="true"]')).toHaveCount(1)
    await expect(requests(page).getByRole('button', { name: he.leaves.edit, exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await requests(page).locator('[data-request]').tap()
  })

  await test.step('two presses mark a range: the bar folds to its place and the action circle carries the days', async () => {
    await main(page).evaluate((element) => element.firstElementChild?.scrollTo({ top: 0 }))
    await wholeBar()
    await day(page, 'שלישי 17.11').tap()
    const ask = nav.getByRole('button', { name: new RegExp(`^${he.leaves.new}`) })
    await expect(ask).toHaveText('ג׳ 17.11')
    await day(page, 'חמישי 19.11').tap()
    await page.waitForTimeout(REST_MS)
    await expect(ask).toHaveText('ג׳ 17.11 - ה׳ 19.11')
    await expect(nav.getByRole('button')).toHaveCount(2)
    await expect(day(page, 'רביעי 18.11')).toHaveAttribute('aria-pressed', 'true')
    expect(await sideways(page)).toBe(false)
    await expectNoViolationsOnceQuiet(page)
    // A scroll neither clears nor unfolds.
    await page.mouse.move(180, 300)
    await page.mouse.wheel(0, 200)
    await page.mouse.wheel(0, -200)
    await page.waitForTimeout(REST_MS)
    await expect(ask).toHaveText('ג׳ 17.11 - ה׳ 19.11')
    // The folded place clears it, and so does a marked day.
    await nav.getByRole('button', { name: he.shell.tabMe, exact: true }).tap()
    await wholeBar()
    await expect(round(page).locator('[aria-pressed="true"]')).toHaveCount(0)
    await day(page, 'שלישי 17.11').tap()
    await day(page, 'שלישי 17.11').tap()
    await wholeBar()
  })

  await test.step('the action circle opens the form with those days, and asks for them', async () => {
    await day(page, 'שלישי 17.11').tap()
    await day(page, 'רביעי 18.11').tap()
    await nav.getByRole('button', { name: new RegExp(`^${he.leaves.new}`) }).tap()
    await expect(drawer(page).getByRole('heading', { name: he.leaves.newTitle })).toBeVisible()
    await expect(drawer(page).getByText(`2 ${he.leaves.days}`, { exact: true })).toBeVisible()
    await drawer(page).getByRole('button', { name: he.common.close }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await wholeBar()
  })

  await test.step('the arrow opens every month of the round in its place, and a small phone holds it', async () => {
    await page.setViewportSize({ width: 320, height: 640 })
    const whole = round(page).getByRole('button', { name: he.me.wholeRound, exact: true })
    await expect(whole).toHaveAttribute('aria-expanded', 'false')
    await whole.tap()
    await expect(whole).toHaveAttribute('aria-expanded', 'true')
    await expect(round(page).getByRole('region', { name: /נובמבר/ })).toBeVisible()
    expect((await kinds(page)).length).toBeGreaterThan(27)
    expect(await sideways(page)).toBe(false)
    await expectNoViolationsOnceQuiet(page)
  })
})
