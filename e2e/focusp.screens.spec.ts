import { test } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { signOut, waitForSettledScreen } from './support/workspace.ts'
test.use({ actionTimeout: 8_000 })
const SIDE = { width: 915, height: 412 }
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
  await page.setViewportSize(SIDE)
  const leave = () => page.getByRole('button', { name: he.workspace.focusExit, exact: true }).tap()
  const ask = async () => { await page.getByRole('button', { name: new RegExp(`^${he.board.options}`) }).tap(); await page.waitForTimeout(300) }
  const enter = async () => { await ask(); await page.getByRole('dialog', { name: he.board.options }).getByRole('button', { name: he.board.focus }).tap() }
  await page.waitForTimeout(1500); await page.setViewportSize(upright); await page.waitForTimeout(1500)
  await shot('9-options', light, async () => { await go('/?view=timeline'); await ask() })
  for (const view of ['calendar', 'timeline', 'list']) { await shot(`9-focus-${view}`, both, async () => { await go(`/?view=${view}`); await enter() }); await leave().catch(() => undefined) }
})
