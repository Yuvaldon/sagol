import { expect, test, type Locator, type Page } from '@playwright/test'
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
  await setUpPlatoon(page, { asksOnly: true })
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

  await test.step('a request that waits is theirs to take back, from its own row, and it asks first (D-555)', async () => {
    await page.goto('/')
    await day(page, '2026-11-25').tap()
    await capsule(page).tap()
    await page.getByRole('textbox', { name: he.screens.reason }).fill('תור לרופא')
    await page.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(main(page).locator('[data-event="pending"]')).toHaveCount(2)
    await waitForSettledScreen(page)
    await day(page, '2026-11-25').tap()
    await expect(panel(page)).toBeVisible()
    await waitForSettledScreen(page)
    await panel(page).locator('[data-request]').filter({ hasText: 'תור לרופא' }).tap()
    await waitForSettledScreen(page)
    await expectNoAxeViolations(page)
    await panel(page).getByRole('button', { name: he.leaves.cancel, exact: true }).tap()
    await page.getByRole('dialog', { name: he.leaves.cancelTitle }).getByRole('button', { name: he.leaves.cancel, exact: true }).tap()
    await expect(main(page).locator('[data-event="pending"]')).toHaveCount(1)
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

  await test.step('one row at the foot of both screens: what adds over the calendar searches the lists, in the very same place (D-541)', async () => {
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto('/')
    await waitForSettledScreen(page)
    const bar = (name: string) => navigation(page).getByRole('button', { name: new RegExp(`^${name}`) })
    const places = async (capsuleOf: Locator) => Promise.all([bar(he.workspace.board), bar(he.screens.people), capsuleOf].map((part) => part.evaluate((element) => {
      const { left, width, top, height } = element.getBoundingClientRect()
      return [left, width, top, height].map(Math.round)
    })))
    const adds = await places(capsule(page))
    await openDay(page, ASKED)
    expect(await places(capsule(page))).toEqual(adds)
    await goTo(page, he.screens.people)
    const search = (label: string) => navigation(page).getByRole('searchbox', { name: label, exact: true })
    const searches = navigation(page).locator('.pair-capsule')
    expect(await places(searches)).toEqual(adds)
    await expect(navigation(page).getByRole('button', { name: he.leaves.new, exact: true })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: he.manage.people.search, exact: true })).toHaveCount(0)
    await expectNoAxeViolations(page)

    // Words found among the requests are looked for among the people too, and the cross takes them out.
    await search(he.screens.searchRequests).fill(SOLDIER.last)
    await expect(main(page).locator('[data-request]')).toHaveCount(1)
    await list(page, he.screens.people).tap()
    await expect(search(he.screens.searchPeople)).toHaveValue(SOLDIER.last)
    await expect(main(page).getByRole('list', { name: he.manage.people.listLabel }).getByRole('listitem')).toHaveCount(1)
    await expectNoAxeViolations(page)
    await navigation(page).getByRole('button', { name: he.screens.clearSearch, exact: true }).tap()
    await expect(search(he.screens.searchPeople)).toHaveValue('')

    // Read to its end, the list moves and the row does not, and its last person stands clear of it.
    const last = main(page).getByRole('list', { name: he.manage.people.listLabel }).getByRole('listitem').last()
    await last.scrollIntoViewIfNeeded()
    await main(page).locator('> div').first().evaluate((element) => { element.scrollTo(0, element.scrollHeight) })
    await waitForSettledScreen(page)
    expect(await places(searches)).toEqual(adds)
    const [end, row] = [await last.boundingBox(), await searches.boundingBox()]
    expect((end?.y ?? 0) + (end?.height ?? 0)).toBeLessThanOrEqual(row?.y ?? 0)
    await page.setViewportSize({ width: 412, height: 839 })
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

  await test.step('and asks for two soldiers together, every week until the round ends, in the same small form (D-544)', async () => {
    await page.goto('/')
    await day(page, '2026-11-16').tap()
    await capsule(page).tap()
    const form = page.getByRole('dialog', { name: he.leaves.new })
    await form.getByRole('button', { name: he.request.forWhom }).tap()
    await expectNoAxeViolations(page)
    await form.getByRole('searchbox', { name: he.request.search }).fill(SOLDIER.last)
    const tick = (name: string) => form.locator('label').filter({ hasText: name })
    await tick(NAME).tap()
    await form.getByRole('searchbox', { name: he.request.search }).fill('')
    await tick(OTHER).tap()
    await expect(form.getByRole('heading')).toHaveText(`2 ${he.request.soldiers}`)
    await form.getByRole('button', { name: he.request.everyone, exact: true }).tap()
    await expect(form.getByRole('button', { name: he.request.clear, exact: true })).toBeVisible()
    await form.getByRole('button', { name: he.request.clear, exact: true }).tap()
    await tick(NAME).tap()
    await tick(OTHER).tap()
    await form.getByRole('button', { name: he.request.chosen }).tap()
    await expect(form.getByRole('button', { name: new RegExp(`${NAME}, ${OTHER}`) })).toBeVisible()

    await form.getByRole('textbox', { name: he.screens.reason }).fill('סדרת טיפולים')
    await form.getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) }).tap()
    await form.getByRole('gridcell', { name: /17 בנובמבר/ }).tap()
    await form.locator('label').filter({ hasText: he.request.repeats }).tap()
    await expect(form.getByRole('button', { name: new RegExp(he.request.repeatsToRoundEnd) })).toContainText('30.11')
    await expectNoAxeViolations(page)
    await form.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(form).toHaveCount(0)
    // Twice each, 16 to 17 and 23 to 24: a third time would end after the round.
    await openDay(page, '2026-11-23')
    const entered = panel(page).locator('[data-request]').filter({ hasText: 'סדרת טיפולים' })
    await expect(entered).toHaveCount(2)
    // Entered by who may approve both, so nothing of it waits (D-589).
    await expect(entered.filter({ hasText: he.leaves.badgeApproved })).toHaveCount(2)
    await expect(panel(page)).toContainText(NAME)
    await expect(panel(page)).toContainText(OTHER)
  })

  await signOut(page)
  await signIn(page, SOLDIER.email)

  await test.step('the soldier reads the answer on the day', async () => {
    await page.goto('/')
    await openDay(page, ASKED)
    await expect(panel(page)).toContainText(REASON)
    await expect(panel(page)).toContainText(he.leaves.badgeApproved)
  })

  const asked = (scope: Locator) => scope.locator('[data-request]').filter({ hasText: he.leaves.changeAsked.trim() })

  await test.step('and asks for one day more, while the leave stays on its own days (D-557)', async () => {
    await panel(page).locator('[data-request]').filter({ hasText: REASON }).tap()
    await waitForSettledScreen(page)
    await panel(page).getByRole('button', { name: he.leaves.requestChange, exact: true }).tap()
    const form = page.getByRole('dialog', { name: he.leaves.requestChange })
    // The days it has are no change.
    await expect(form.getByRole('button', { name: he.leaves.submit, exact: true })).toBeDisabled()
    await form.getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) }).tap()
    await form.getByRole('gridcell', { name: /19 בנובמבר/ }).tap()
    await expectNoAxeViolations(page)
    await form.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(form).toHaveCount(0)
    await expect(asked(panel(page))).toContainText('19.11')
    await expect(panel(page)).toContainText(he.board.waits)
    await expectNoAxeViolations(page)
  })

  await signOut(page)
  await signIn(page, COMMANDER.email)

  await test.step('their commander answers it where every request is answered, and the leave moves', async () => {
    await page.goto('/')
    await goTo(page, he.screens.people)
    await expect(asked(main(page))).toHaveCount(1)
    await answer(page, he.leaves.changeAsked.trim(), he.leaves.approve)
    await expect(page.getByRole('status').filter({ hasText: he.today.changeApproved })).toBeVisible()
    await expect(asked(main(page))).toHaveCount(0)
    await expectNoAxeViolations(page)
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
