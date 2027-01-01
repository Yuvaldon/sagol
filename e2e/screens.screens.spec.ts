import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { drag } from './support/touch.ts'
import { OWNER, capsule, expectNoAxeViolations, navigation, openModule, openProfile, openTab, signIn, signOut, waitForSettledScreen } from './support/workspace.ts'

// The pilot in two screens (D-536), on a phone, with a platoon of 18: a soldier asks from the calendar and sees nobody
// but themself; their commander declines, takes it back and approves, copies the day's report and looks at a soldier's
// calendar; an administrator still reaches every tool. Sample data, tests only.

const SETUP_MS = 120_000
const NAME = `${SOLDIER.first} ${SOLDIER.last}`
const OTHER = 'יונתן מזרחי'
const REASON = 'טיול לצפון עם הילדים'
const ASKED = '2026-11-18'

const main = (page: Page) => page.getByRole('main')
const day = (page: Page, date: string) => main(page).locator(`[data-day="${date}"]`)
/** The day under the month. In the whole month it waits below it, inert, so that a swipe finds it there. */
const panel = (page: Page) => page.locator(`section[aria-label="${he.board.dayPanel}"]:not([inert])`)
/** One of the two lists of the people, by its title. */
const list = (page: Page, title: string) => main(page).getByRole('tab', { name: new RegExp(`^${title}`) })
const answered = (page: Page) => main(page).locator('[data-answered]')
const choice = (page: Page, name: string) => page.getByRole('radio', { name, exact: true })

/** In the whole month the first press chooses a day, and the second raises it (D-538). */
async function openDay(page: Page, date: string) {
  await day(page, date).tap()
  await expect(day(page, date)).toHaveAttribute('aria-pressed', 'true')
  await waitForSettledScreen(page)
  await expect(panel(page)).toHaveCount(0)
  await day(page, date).tap()
  await expect(panel(page)).toBeVisible()
  await waitForSettledScreen(page)
}

async function goTo(page: Page, place: string) {
  await navigation(page).getByRole('button', { name: new RegExp(`^${place}`) }).tap()
  await waitForSettledScreen(page)
}

/** Opens a request in the list it stands in, and says a word of its actions. */
async function answer(page: Page, name: string, word: string) {
  const row = main(page).locator('[data-request]').filter({ hasText: name })
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.tap()
  await waitForSettledScreen(page)
  await main(page).getByRole('button', { name: word, exact: true }).tap()
}

test.use({ actionTimeout: 8_000 })

test('from a day of a soldier’s calendar to the answer they read there', async ({ page, context }) => {
  test.setTimeout(SETUP_MS + 240_000)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page)

  await test.step('a soldier has one screen: the month, a capsule, and nobody else', async () => {
    await expect(capsule(page)).toBeVisible()
    await expect(navigation(page).getByRole('button')).toHaveCount(1)
    await expect(page.getByRole('radiogroup', { name: he.screens.who })).toHaveCount(0)
    await expect(main(page)).not.toContainText(COMMANDER.last)
    await expectNoAxeViolations(page)
  })

  await test.step('a press on a day chooses it, and the capsule follows; the month stays whole (D-538)', async () => {
    await day(page, ASKED).tap()
    await expect(day(page, ASKED)).toHaveAttribute('aria-pressed', 'true')
    await expect(capsule(page)).toContainText('18 בנוב')
    await day(page, '2026-11-20').tap()
    await expect(capsule(page)).toContainText('20 בנוב')
    await waitForSettledScreen(page)
    await expect(panel(page)).toHaveCount(0)
    // A swipe up raises the day that was chosen; lowered again, the month is as it was before.
    const at = await day(page, '2026-11-20').boundingBox()
    if (at === null) throw new Error('no day')
    await drag(page, { x: at.x + at.width / 2, y: at.y + 200 }, { x: at.x + at.width / 2, y: at.y }, { hold: 0 })
    await expect(panel(page)).toContainText('20')
    await page.keyboard.press('Escape')
    await expect(panel(page)).toHaveCount(0)
    await expect(day(page, '2026-11-20')).toHaveAttribute('aria-pressed', 'false')
  })

  await test.step('they ask from the month for the day they chose, write why, and see the request on it', async () => {
    await waitForSettledScreen(page)
    await day(page, ASKED).tap()
    await capsule(page).tap()
    await page.getByRole('textbox', { name: he.screens.reason }).fill(REASON)
    await expectNoAxeViolations(page)
    await page.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(main(page).locator('[data-event="pending"]')).toHaveCount(1)
    // A request that waits takes nobody away: the purple runs on behind the number, and no other ground does.
    await expect(main(page).locator('[data-kind]:not([data-kind="present"])')).toHaveCount(0)
    await expect(day(page, ASKED).locator('[data-kind="present"]')).toHaveCount(1)
    await waitForSettledScreen(page)
    await day(page, ASKED).tap()
    await expect(panel(page).getByText(REASON)).toBeVisible()
    await expect(panel(page)).toContainText(he.board.waits)
    await expectNoAxeViolations(page)
  })

  await signOut(page)
  await enterAsSoldier(page, COMMANDER)

  await test.step('their commander finds it in the day of everyone’s calendar', async () => {
    // The address still names the day the soldier had left: the commander starts from the month.
    await page.goto('/')
    await openDay(page, ASKED)
    await expect(panel(page).locator('[data-request]').filter({ hasText: NAME })).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('declines, takes it back, and approves, from the people’s screen', async () => {
    await page.goto('/')
    await goTo(page, he.screens.people)
    // What waits comes first, and is where the screen opens, also after the other list was in sight (D-540).
    const [requests, people] = [list(page, he.screens.requests), list(page, he.screens.people)]
    await expect(main(page).getByRole('tab')).toHaveText([new RegExp(`^${he.screens.requests}`), he.screens.people])
    await expect(requests).toHaveAttribute('aria-selected', 'true')
    await people.tap()
    await expect(people).toHaveAttribute('aria-selected', 'true')
    await expectNoAxeViolations(page)
    await page.goto('/')
    await goTo(page, he.screens.people)
    await expect(main(page).locator('[data-request]')).toHaveCount(4)
    await expectNoAxeViolations(page)
    await answer(page, NAME, he.leaves.reject)
    await answered(page).getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(answered(page)).toHaveCount(0)
    await answer(page, NAME, he.leaves.approve)
    await expect(answered(page)).toContainText(he.leaves.badgeApproved)
    await expect(main(page).locator('[data-request]').filter({ hasText: NAME })).toHaveCount(0, { timeout: 12_000 })
    await answer(page, OTHER, he.leaves.reject)
    await expect(main(page).locator('[data-request]')).toHaveCount(2, { timeout: 12_000 })
  })

  await test.step('opens the soldier in their row, and looks at their calendar', async () => {
    await page.goto('/')
    await goTo(page, he.screens.people)
    await list(page, he.screens.people).tap()
    await expect(main(page).getByRole('heading', { level: 2 })).toHaveCount(0)
    await main(page).getByRole('button', { name: new RegExp(NAME) }).tap()
    await expect(main(page).getByText(REASON)).toBeVisible()
    await waitForSettledScreen(page)
    await expectNoAxeViolations(page)
    await main(page).getByRole('button', { name: he.screens.viewCalendar, exact: true }).tap()
    await openDay(page, ASKED)
    await expect(panel(page).getByText(REASON)).toBeVisible()
    await page.getByRole('button', { name: new RegExp(he.screens.everyone) }).tap()
    await expect(page.getByRole('radio', { name: he.screens.whoAll })).toBeChecked()
  })

  await test.step('and copies the report of a day', async () => {
    await page.goto('/')
    await openDay(page, '2026-11-11')
    await choice(page, he.screens.report).tap()
    await expectNoAxeViolations(page)
    await panel(page).getByRole('button', { name: he.presence.copy, exact: true }).tap()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(COMMANDER.last)
  })

  await signOut(page)
  await signIn(page, SOLDIER.email)

  await test.step('the soldier reads the answer on the day', async () => {
    await page.goto('/')
    await openDay(page, ASKED)
    await expect(panel(page)).toContainText(REASON)
    await expect(panel(page)).toContainText(he.leaves.badgeApproved)
  })
})

test('an administrator reaches every tool from the profile', async ({ page }) => {
  test.setTimeout(SETUP_MS + 60_000)
  await setUpPlatoon(page)
  await openTab(page, 'board')
  await (await openProfile(page)).getByRole('button', { name: he.navigation.tab, exact: true }).tap()
  await expect(page.getByRole('heading', { level: 1, name: he.navigation.tab, exact: true })).toBeVisible()
  await expectNoAxeViolations(page)
  for (const tool of [he.units.open, he.leaveTypes.open, he.transfer.open]) {
    await openModule(page, tool)
    await page.getByRole('button', { name: he.common.close }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await signOut(page)
  await signIn(page, OWNER.email)
  await expect(capsule(page)).toBeVisible()
})
