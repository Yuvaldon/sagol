import type { Server } from 'node:http'
import { devices, expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NOW } from './support/leaves.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { answerCall, serveFrom, signInAs } from './support/server.ts'
import { capsule, expectNoAxeViolations, openProfile, waitForSettledScreen } from './support/workspace.ts'

// A phone whose network goes and comes back (D-578, D-579), on a production build with its service worker. What is asked of
// the server is answered by another page (`support/server.ts`), whose own unit this phone shows. Sample data, tests only.

const SETUP_MS = 120_000
const LINE = `${he.offline.line} · ${he.offline.updated}12:00`

test.use({ actionTimeout: 8_000 })

const line = (page: Page) => page.getByText(LINE, { exact: true })
const row = (page: Page, name: string) => page.locator('[data-request]').filter({ hasText: name })
const list = (page: Page, which: string) => page.getByRole('tablist', { name: he.screens.lists }).getByRole('tab', { name: new RegExp(`^${which}`) })

interface Stored {
  readonly id: string
  readonly status: string
  readonly version: number
  readonly start_date: string
  readonly soldier_id: string
}

test('with no network the app opens on what the phone knows, and what is done goes when it is back', async ({ page, context, browser }) => {
  test.setTimeout(SETUP_MS + 180_000)
  const unit = await browser.newPage({ ...devices['Pixel 7'], baseURL: 'http://localhost:5175', locale: 'he-IL', timezoneId: 'Asia/Jerusalem' })
  await setUpPlatoon(unit)
  await unit.goto('/')
  let server: Server | null = await serveFrom(unit)
  const stored = async (): Promise<readonly Stored[]> => {
    const { result } = await answerCall(unit, { kind: 'repositories', group: 'leaves', method: 'list', args: [{ ids: null, window: null, soldier_ids: null, statuses: null }] })
    const { value }: { readonly value: readonly Stored[] } = JSON.parse(JSON.stringify(result))
    return value
  }
  const asked = (await stored()).filter(({ status }) => status === 'pending')
  expect(asked).toHaveLength(3)

  await page.clock.setFixedTime(NOW)
  await signInAs(page, unit)
  await page.goto('/')
  await expect(capsule(page)).toBeVisible()
  await expect(line(page)).toHaveCount(0)
  // The app itself is kept by its worker, and what it read a moment after it arrived.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await waitForSettledScreen(page)
  await page.waitForTimeout(4_000)

  await test.step('opened with no network: the calendar, the gantt and the people are there, with one quiet line', async () => {
    await context.setOffline(true)
    await page.reload()
    await expect(capsule(page)).toBeVisible()
    await expect(line(page)).toBeVisible()
    // In the colors the phone asks for, and readable over whatever runs under it (D-581).
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('data-appearance', 'dark')
    await expectNoAxeViolations(page)
    await page.emulateMedia({ colorScheme: 'light' })
    await expectNoAxeViolations(page)
    await page.getByRole('button', { name: new RegExp(he.screens.people) }).tap()
    await list(page, he.screens.people).tap()
    await page.getByRole('button', { name: /אורן ברק/ }).first().tap()
    await expect(page.getByText('050-0000000').first()).toBeVisible()
    await expect(line(page)).toBeVisible()
  })

  await test.step('an answer and a request stand at once, and say that they wait', async () => {
    await list(page, he.screens.requests).tap()
    await row(page, 'איתי').tap()
    await page.getByRole('group', { name: he.leaves.actionsLabel }).getByRole('button', { name: he.leaves.approve }).tap()
    await expect(page.locator('[data-answered="approve"]')).toContainText(he.offline.later)
    await expect(page.locator('[data-answered]')).toHaveCount(0, { timeout: 15_000 })
    await row(page, 'יונתן').tap()
    await page.getByRole('group', { name: he.leaves.actionsLabel }).getByRole('button', { name: he.leaves.reject }).tap()
    await expect(page.locator('[data-answered="reject"]')).toContainText(he.offline.later)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expectNoAxeViolations(page)

    await page.goto('/?tab=board&view=calendar&day=2026-11-24')
    await capsule(page).tap()
    const form = page.getByRole('dialog', { name: he.leaves.new })
    await form.getByRole('button', { name: he.request.forWhom }).tap()
    await form.locator('label').filter({ hasText: 'תומר מלכה' }).tap()
    await form.getByRole('button', { name: he.request.chosen }).tap()
    await form.getByRole('textbox', { name: he.screens.reason }).fill('יום הולדת')
    await form.getByRole('button', { name: he.leaves.submit, exact: true }).tap()
    await expect(form).toHaveCount(0)
    await expect(page.getByText(he.offline.requestLater)).toBeVisible()
    // Entered by who may approve it, so it stands approved, and until it is sent it may be taken back (D-589).
    const entered = page.locator('[data-request]').filter({ hasText: 'יום הולדת' })
    await expect(entered).toContainText(he.offline.later)
    await entered.tap()
    await expect(page.getByRole('group', { name: he.leaves.actionsLabel }).getByRole('button')).toHaveText([he.board.cancelLeave])
    await entered.tap()
  })

  await test.step('closed and opened again with no network, they still wait', async () => {
    await page.reload()
    await expect(line(page)).toBeVisible()
    await page.goto('/?tab=board&view=calendar&day=2026-11-17')
    await expect(page.locator('[data-unsent]')).toHaveCount(1)
    await expectNoAxeViolations(page)
  })

  await test.step('leaving the account would lose them, so it asks; and with no network nobody leaves', async () => {
    const profile = await openProfile(page)
    await profile.getByText(he.account.signOut).tap()
    const question = page.getByRole('alertdialog')
    await expect(question).toContainText(he.offline.leaveTitle)
    await question.getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(question).toHaveCount(0)
  })

  await test.step('back: they are sent in their order, the one someone else answered meanwhile is told of, and the line goes', async () => {
    const other = asked.find(({ start_date }) => start_date === '2026-11-14')
    if (other === undefined) throw new Error('no such request')
    await answerCall(unit, { kind: 'commands', group: 'leaves', method: 'transition', args: [{ id: other.id, expected_version: other.version, transition: 'approve', acknowledged_rule_ids: [], comment: null }] })
    await context.setOffline(false)
    const refusal = page.getByRole('alert').filter({ hasText: he.offline.refused.reject })
    await expect(refusal).toContainText(he.offline.refused.already, { timeout: 20_000 })
    await expect(refusal).toContainText('יונתן מזרחי')
    await expect(line(page)).toHaveCount(0)
    await expect(page.locator('[data-unsent]')).toHaveCount(0)
    await expectNoAxeViolations(page)
    await refusal.getByRole('button', { name: he.common.close }).tap()
    await expect(refusal).toHaveCount(0)
    // One of the three was never answered, and the new one is there, once, as its maker may approve it (D-589).
    const days = async (stands: string) => (await stored()).filter(({ status, start_date }) => status === stands && ['2026-11-12', '2026-11-24'].includes(start_date)).map(({ start_date }) => start_date)
    expect(await days('pending')).toEqual(['2026-11-12'])
    expect(await days('approved')).toEqual(['2026-11-24'])
  })

  await test.step('a server that is gone while the phone has a signal is no connection either', async () => {
    const closing = server
    server = null
    closing?.closeAllConnections()
    await new Promise((done) => closing?.close(done))
    await page.reload()
    await expect(line(page)).toBeVisible({ timeout: 20_000 })
    await expect(capsule(page)).toBeVisible()
    server = await serveFrom(unit)
    await expect(line(page)).toHaveCount(0, { timeout: 20_000 })
  })

  await test.step('left, the phone keeps nothing', async () => {
    const profile = await openProfile(page)
    await profile.getByText(he.account.signOut).tap()
    await expect(page).toHaveURL(/sign-in/, { timeout: 15_000 })
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText(he.offline.hint)).toBeVisible()
  })
  await context.setOffline(false)
  server?.closeAllConnections()
  server?.close()
  await unit.close()
})
