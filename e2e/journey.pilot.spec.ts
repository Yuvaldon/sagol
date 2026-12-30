import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { choose, closeDrawer, drawer } from './support/leaves.ts'
import { COMMANDER, REQUEST, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { OWNER, navigation, openRequests, openTab, signIn, signOut, tab, waitForSettledScreen } from './support/workspace.ts'

// The pilot from end to end, on a phone, with a platoon of 18 and nobody but its people: a soldier marks days and asks,
// their commander declines, takes it back and approves, and the soldier is told and sees it everywhere their days show. A
// commander's note to themself (D-534) is there for them, and not for the administrator. Sample data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
const NAME = `${SOLDIER.first} ${SOLDIER.last}`
const DECLINED = 'יונתן מזרחי'
const NOTE = 'ביקש ברגע האחרון'
const DAYS = 'שלישי 17.11 - רביעי 18.11'

const main = (page: Page) => page.getByRole('main')
const approvals = (page: Page) => main(page).getByRole('region', { name: he.today.approvals })
const mine = (page: Page) => main(page).getByRole('region', { name: he.me.myRequests })
const round = (page: Page) => main(page).getByRole('region', { name: he.me.myRotation })
const answered = (page: Page) => approvals(page).locator('[data-answered]')
const say = (page: Page, word: string) => approvals(page).getByRole('button', { name: word, exact: true }).tap()

async function enterAgain(page: Page, email: string) {
  await signOut(page)
  await signIn(page, email)
  await expect(tab(page, 'today')).toHaveAttribute('aria-current', 'page')
  await waitForSettledScreen(page)
}

/** Opens a waiting request on "היום". */
async function openRow(page: Page, name: string) {
  const row = approvals(page).locator('[data-request]').filter({ hasText: name })
  await expect(row).toHaveCount(1)
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.tap()
  await page.waitForTimeout(REST_MS)
}

/** Opens the closed request of a soldier, from the page of requests. */
async function openClosed(page: Page, name: string) {
  await openRequests(page)
  await page.getByRole('button', { name: he.today.closedDoor }).tap()
  await page.getByRole('list', { name: he.inbox.closedLabel }).getByRole('button').filter({ hasText: name }).first().tap()
  await expect(page.getByRole('dialog').getByRole('heading', { name })).toBeVisible()
}

test.use({ actionTimeout: 8_000 })

test('from a day marked by a soldier to the answer they read, and a note only its writer sees', async ({ page }) => {
  test.setTimeout(SETUP_MS + 240_000)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page)

  await test.step('a soldier marks two days in their round, and asks for them', async () => {
    await openTab(page, 'me')
    await waitForSettledScreen(page)
    for (const day of ['שלישי 17.11', 'רביעי 18.11']) await round(page).getByRole('button', { name: new RegExp(`^${day}`) }).tap()
    await navigation(page).getByRole('button', { name: new RegExp(`^${he.leaves.new}`) }).tap()
    // A soldier asks for themself: no field says who.
    await expect(drawer(page).getByText(he.leaves.soldier, { exact: true })).toHaveCount(0)
    await choose(page, he.leaves.type, REQUEST)
    await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await openTab(page, 'today')
    await expect(mine(page).getByRole('listitem').filter({ hasText: DAYS })).toContainText(he.board.waits)
  })

  await signOut(page)
  await enterAsSoldier(page, COMMANDER)
  await waitForSettledScreen(page)

  await test.step('their commander declines, takes it back, and approves', async () => {
    await openRow(page, NAME)
    await say(page, he.leaves.reject)
    await answered(page).getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(answered(page)).toHaveCount(0)
    await openRow(page, NAME)
    await say(page, he.leaves.approve)
    await expect(answered(page)).toContainText(he.leaves.badgeApproved)
    await expect(answered(page)).toHaveCount(0, { timeout: 12_000 })
  })

  await test.step('and declines another, with a note to themself', async () => {
    await openRow(page, DECLINED)
    await say(page, he.leaves.reject)
    await answered(page).getByRole('button', { name: he.leaves.ownNote, exact: true }).tap()
    await page.getByRole('textbox', { name: he.leaves.ownNoteLabel }).fill(NOTE)
    await answered(page).getByRole('button', { name: he.common.save, exact: true }).tap()
    await expect(answered(page)).toHaveCount(0, { timeout: 12_000 })
    await openClosed(page, DECLINED)
    await expect(page.getByText(NOTE)).toBeVisible()
    await closeDrawer(page)
    await page.goto('/')
  })

  await enterAgain(page, OWNER.email)

  await test.step('an administrator opens the same request, and finds no note', async () => {
    await openClosed(page, DECLINED)
    await expect(page.getByRole('dialog').getByRole('button', { name: he.leaves.historyOnly })).toBeVisible()
    await expect(page.getByText(NOTE)).toHaveCount(0)
    await expect(page.getByRole('button', { name: he.leaves.ownNote, exact: true })).toHaveCount(0)
    await closeDrawer(page)
    await page.goto('/')
  })

  await enterAgain(page, SOLDIER.email)

  await test.step('the soldier is told, and sees it approved on "היום" and in their round', async () => {
    const row = mine(page).getByRole('listitem').filter({ hasText: DAYS })
    await expect(row).toContainText(he.leaves.badgeApproved)
    await main(page).getByRole('button', { name: new RegExp(`^${he.me.notificationsTitle}`) }).tap()
    await expect(page.getByRole('list', { name: he.me.notificationsTitle }).getByRole('button').filter({ hasText: '17.11 - ' }).first()).toBeVisible()
    await expect(page.getByRole('list', { name: he.me.notificationsTitle })).not.toContainText(NOTE)
    await openTab(page, 'me')
    await waitForSettledScreen(page)
    await expect(round(page).getByRole('button', { name: new RegExp('^שלישי 17.11') })).toHaveAccessibleName(new RegExp(he.me.dayKinds.away))
  })
})
