import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, openRequests, signOut, waitForSettledScreen } from './support/workspace.ts'

// A note to oneself on a declined request (D-534), with a platoon of 18: written in the row's own place while the answer can
// be taken back, read and changed later from the closed request, and never shown to the soldier. RTL, with axe. Sample
// data, tests only.

const SETUP_MS = 120_000
const REST_MS = 700
/** Longer than an answer stays in its row. */
const PAST_ITS_SECONDS_MS = 8_000
const FIRST = 'לדבר איתו ביום ראשון'
const LATER = 'דיברנו, ינסה בשבוע הבא'

const card = (page: Page) => page.getByRole('main').getByRole('region', { name: he.today.approvals })
const field = (page: Page) => page.getByRole('textbox', { name: he.leaves.ownNoteLabel })

test.use({ actionTimeout: 8_000 })

test('a note to oneself on a declined request: written in its row, kept for its writer, and shown to nobody else', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await page.goto('/?tab=today')
  await waitForSettledScreen(page)
  const answered = card(page).locator('[data-answered]')

  await test.step('right after the decline a word opens it, and the row waits for as long as it is open', async () => {
    const rows = card(page).locator('[data-request]')
    await rows.first().tap()
    await page.waitForTimeout(REST_MS)
    await card(page).getByRole('button', { name: he.leaves.reject, exact: true }).tap()
    await answered.getByRole('button', { name: he.leaves.ownNote, exact: true }).tap()
    await expect(field(page)).toBeFocused()
    await expectNoAxeViolations(page)
    await page.waitForTimeout(PAST_ITS_SECONDS_MS)
    await expect(answered).toHaveCount(1)
    await field(page).fill(FIRST)
    await answered.getByRole('button', { name: he.common.save, exact: true }).tap()
    await expect(field(page)).toHaveCount(0)
    await expect(answered.getByRole('button', { name: he.common.cancel, exact: true })).toBeVisible()
    await expect(answered).toHaveCount(0, { timeout: 12_000 })
  })

  await test.step('an approval has no such word', async () => {
    const rows = card(page).locator('[data-request]')
    await rows.first().tap()
    await page.waitForTimeout(REST_MS)
    await card(page).getByRole('button', { name: he.leaves.approve, exact: true }).tap()
    await expect(answered.getByRole('button', { name: he.common.cancel, exact: true })).toBeVisible()
    await expect(answered.getByRole('button', { name: he.leaves.ownNote, exact: true })).toHaveCount(0)
  })

  await test.step('later the closed request shows it, and it is changed there', async () => {
    await openRequests(page)
    await page.getByRole('button', { name: he.today.closedDoor }).tap()
    await page.getByRole('list', { name: he.inbox.closedLabel }).getByRole('button').first().tap()
    const opened = page.getByRole('dialog').last()
    await expect(opened.getByText(FIRST)).toBeVisible()
    await expectNoAxeViolations(page)
    await opened.getByRole('button', { name: he.leaves.ownNote, exact: true }).tap()
    await expect(field(page)).toHaveValue(FIRST)
    await field(page).fill(LATER)
    await opened.getByRole('button', { name: he.common.save, exact: true }).tap()
    await expect(opened.getByText(LATER)).toBeVisible()
    await expect(opened.getByText(FIRST)).toHaveCount(0)
  })

  await page.goto('/')
  await waitForSettledScreen(page)
  await signOut(page)
  await enterAsSoldier(page)

  await test.step('a soldier is offered no such word anywhere on their own page', async () => {
    await page.goto('/?tab=me')
    await waitForSettledScreen(page)
    await expect(page.getByRole('button', { name: he.leaves.ownNote, exact: true })).toHaveCount(0)
    await expect(page.getByText(LATER)).toHaveCount(0)
  })
})
