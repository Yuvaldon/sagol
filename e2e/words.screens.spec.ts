import { test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { navigation, signOut, waitForSettledScreen } from './support/workspace.ts'

// Pictures and the words on them only, invented people (throwaway branch).
test.use({ actionTimeout: 4_000 })

function walker(page: Page) {
  mkdirSync('shots', { recursive: true })
  const shot = async (name: string) => {
    await page.addStyleTag({ content: 'aside.under-dialogs{display:none!important}' }).catch(() => undefined)
    await waitForSettledScreen(page).catch(() => undefined)
    await page.waitForTimeout(500)
    await page.screenshot({ path: `shots/${name}.png` })
    const words = await page.evaluate(() => {
      const said = [...document.querySelectorAll('[aria-label],[title],[placeholder]')].map((e) => `[${e.getAttribute('aria-label') ?? e.getAttribute('title') ?? e.getAttribute('placeholder') ?? ''}]`)
      return [document.body.innerText, ...new Set(said)].join('\n')
    })
    writeFileSync(`shots/${name}.txt`, words)
  }
  const step = async (name: string, run: () => Promise<void>) => {
    try { await run(); await shot(name); console.log('ok', name) } catch (error) { console.log('MISS', name, String(error).slice(0, 250)); await shot(`miss-${name}`).catch(() => undefined) }
  }
  return step
}
const main = (page: Page) => page.getByRole('main')

test('commander', async ({ page }) => {
  test.setTimeout(420_000)
  const step = walker(page)
  await setUpPlatoon(page)
  const go = (at: string) => async () => { await page.goto(at); await page.waitForTimeout(1200) }
  await step('01-calendar', go('/'))
  await step('02-day', async () => { const d = page.locator('[data-date="2026-11-10"]').first(); await d.tap(); await d.tap(); await page.waitForTimeout(700) })
  await step('03-gantt', go('/?view=timeline'))
  await step('04-options', async () => { await page.getByRole('button', { name: he.board.options }).first().tap() })
  await step('05-movements', go('/?view=list'))
  await step('06-new', async () => { await go('/')(); await page.getByRole('button', { name: new RegExp(`^${he.screens.addOn}`) }).first().tap() })
  await step('07-requests', async () => { await go('/')(); await navigation(page).getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap() })
  await step('08-request-open', async () => { await main(page).locator('[data-request]').first().tap() })
  await step('09-people', async () => { await main(page).getByText(he.screens.people, { exact: true }).first().tap() })
  await step('10-person', async () => { await main(page).getByRole('button', { name: new RegExp(SOLDIER.last) }).first().tap() })
  for (const [n, p] of [['20', 'tools'], ['21', 'settings'], ['22', 'soldiers'], ['23', 'rules'], ['24', 'preferences'], ['25', 'add_soldiers'], ['26', 'joins']]) await step(`${n}-${p}`, go(`/?page=${p}`))
  await step('27-card', async () => { await go('/?page=soldiers')(); await main(page).getByRole('button', { name: new RegExp(SOLDIER.last) }).first().tap() })
  for (const [n, p] of [['30', 'leave_types'], ['31', 'command_ranks'], ['32', 'roles'], ['33', 'rank_bindings'], ['34', 'access_grants'], ['35', 'deployments'], ['36', 'units'], ['37', 'notifications']]) await step(`${n}-${p}`, go(`/?page=tools&panel=${p}`))
  await step('38-report', go('/?panel=presence&day=2026-11-10'))
  await page.setViewportSize({ width: 1280, height: 860 })
  await step('40-wide-calendar', go('/?view=calendar'))
  await step('41-wide-day', async () => { await page.locator('[data-date="2026-11-10"]').first().click() })
  await step('42-wide-gantt', go('/?view=timeline'))
  await step('43-wide-table', go('/?view=table'))
})

test('soldier', async ({ page }) => {
  test.setTimeout(420_000)
  const step = walker(page)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page, SOLDIER)
  await step('50-mine', async () => { await page.goto('/'); await page.waitForTimeout(1200) })
  await step('51-new', async () => { await page.getByRole('button', { name: new RegExp(`^${he.screens.addOn}`) }).first().tap() })
  await step('52-profile', async () => { await page.goto('/'); await page.waitForTimeout(900); await page.getByRole('button', { name: he.screens.profile }).first().tap() })
  await step('53-waiting', async () => { await page.goto('/?panel=notifications'); await page.waitForTimeout(900) })
  await signOut(page).catch(() => undefined)
  await enterAsSoldier(page, COMMANDER)
  await step('60-commander', async () => { await page.goto('/?view=timeline'); await page.waitForTimeout(1200) })
  // An approved leave, and the question before it ends.
  await step('61-approved', async () => { await page.goto('/?view=list'); await page.waitForTimeout(1200); await main(page).locator('[data-line="approved"] [data-request], [data-request]').last().tap() })
  await step('62-cancel', async () => { await page.getByRole('button', { name: he.board.cancelLeave, exact: true }).first().tap() })
})
