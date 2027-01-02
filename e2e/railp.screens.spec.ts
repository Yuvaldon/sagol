import { test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { fingers } from './support/touch.ts'
import { signOut, waitForSettledScreen } from './support/workspace.ts'
test.use({ actionTimeout: 8_000 })
const SIDE = { width: 915, height: 412 }
const middle = async (page: Page, css: string) => { const box = await page.locator(css).first().boundingBox(); if (box === null) throw new Error(`no ${css}`); return { x: box.x + box.width / 2, y: box.y + box.height / 2 } }
test('rail pictures', async ({ page }) => {
  test.setTimeout(420_000)
  await setUpPlatoon(page, { asksOnly: true })
  await signOut(page); await enterAsSoldier(page, COMMANDER); await waitForSettledScreen(page)
  await page.getByRole('radio', { name: he.screens.whoAll }).tap(); await waitForSettledScreen(page)
  const upright = page.viewportSize() ?? { width: 412, height: 839 }
  const shot = async (name: string, schemes: readonly ('light' | 'dark')[], run: () => Promise<void>) => {
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme })
      try { await run(); await waitForSettledScreen(page); await page.waitForTimeout(700); console.log('ok', scheme, name) } catch (error) { console.log('MISS', scheme, name, String(error).slice(0, 400)) }
      
      await page.screenshot({ path: `shots/r-${scheme}-${name}.png` }).catch(() => undefined)
    }
  }
  const both = ['light', 'dark'] as const, light = ['light'] as const
  const go = async (address: string) => { await page.goto('about:blank'); await page.goto(address); await page.getByRole('main').waitFor(); await page.waitForTimeout(900); if ((page.viewportSize()?.width ?? 0) < 600) { const exit = page.getByRole('button', { name: he.workspace.focusExit }); if (await exit.isVisible()) { await exit.tap(); await page.waitForTimeout(500) } } await page.getByRole('navigation').first().waitFor(); await waitForSettledScreen(page) }
  const open = () => page.getByRole('button', { name: he.screens.openBar }).tap()
  const CAL = '/?view=calendar&day=2026-11-12'
  const range = async () => { await go(CAL); await fingers(page, [[await middle(page, '[data-day="2026-11-17"]')]], { hold: 800 }); await page.waitForTimeout(300); await page.locator('[data-day="2026-11-20"]').first().tap() }
  const openDay = async () => { const date = page.getByRole('group', { name: he.board.days }).getByRole('button', { name: /12 בנובמבר/ }); await date.tap(); await page.waitForTimeout(300); await date.tap() }
  const own = async () => { await go(CAL); await page.getByRole('radio', { name: he.screens.whoMe }).tap(); await page.waitForTimeout(500) }
  const everyone = async () => { await page.getByRole('radio', { name: he.screens.whoAll }).tap(); await page.waitForTimeout(400) }
  await page.setViewportSize(SIDE)
  await shot('1-calendar', both, () => go(CAL))
  await shot('2-open', both, async () => { await go(CAL); await open() })
  await shot('2-open-away', light, async () => { await go('/?view=calendar&day=2027-01-06'); await open() })
  await shot('3-range', both, range)
  await shot('3-range-open', both, async () => { await range(); await open() })
  await shot('4-gantt', both, async () => { await go('/?view=timeline'); await openDay() })
  await shot('4-gantt-open', both, async () => { await go('/?view=timeline'); await openDay(); await open() })
  await shot('5-movements', both, () => go('/?view=list'))
  await shot('5-movements-open', light, async () => { await go('/?view=list'); await open() })
  await shot('6-own', both, own); await everyone().catch(() => undefined)
  await shot('6-own-open', light, async () => { await own(); await open() }); await page.mouse.click(300, 380); await everyone().catch(() => undefined)
  for (const height of [360, 320]) {
    await page.setViewportSize({ width: 800, height })
    await shot(`low-${String(height)}`, light, () => go(CAL))
    await shot(`low-${String(height)}-open`, light, async () => { await go(CAL); await open() })
    await shot(`low-${String(height)}-away`, light, async () => { await go('/?view=calendar&day=2027-01-06'); await open() })
    await shot(`low-${String(height)}-gantt`, light, async () => { await go('/?view=timeline'); await open() })
  }
  await page.setViewportSize(upright)
  await shot('7-gantt-upright', both, async () => { await go('/?view=timeline'); await openDay() })
})
