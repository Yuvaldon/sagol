import { test } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { signOut, waitForSettledScreen } from './support/workspace.ts'
test.use({ actionTimeout: 8_000 })
const SIDE = { width: 915, height: 412 }
test('split pictures', async ({ page }) => {
  test.setTimeout(420_000)
  await setUpPlatoon(page, { asksOnly: true })
  await signOut(page); await enterAsSoldier(page, COMMANDER); await waitForSettledScreen(page)
  await page.getByRole('radio', { name: he.screens.whoAll }).tap(); await waitForSettledScreen(page)
  const upright = page.viewportSize() ?? { width: 412, height: 839 }
  const shot = async (name: string, schemes: readonly ('light' | 'dark')[], run: () => Promise<void>) => {
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme })
      try { await run(); await waitForSettledScreen(page); await page.waitForTimeout(700); console.log('ok', scheme, name) } catch (error) { console.log('MISS', scheme, name, String(error).slice(0, 400)) }
      await page.screenshot({ path: `shots/g-${scheme}-${name}.png` }).catch(() => undefined)
    }
  }
  const both = ['light', 'dark'] as const, light = ['light'] as const
  const go = async (address: string) => { await page.goto('about:blank'); await page.goto(address); await page.getByRole('main').waitFor(); await page.waitForTimeout(900); await waitForSettledScreen(page) }
  const openDay = async () => { const date = page.getByRole('group', { name: he.board.days }).getByRole('button', { name: /12 בנובמבר/ }); await date.tap(); await page.waitForTimeout(300); await date.tap(); await page.waitForTimeout(500) }
  const edge = page.getByRole('separator')
  const frames = async (name: string, dx: number, dy: number, slow: number) => {
    const session = await page.context().newCDPSession(page)
    await session.send('Emulation.setCPUThrottlingRate', { rate: slow })
    const box = await edge.boundingBox(); if (box === null) { console.log('no edge', name); return }
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await page.evaluate(() => { const held: number[] = []; Reflect.set(window, 'held', held); let last = performance.now(); const tick = () => { const now = performance.now(); held.push(Math.round(now - last)); last = now; if (held.length < 400) requestAnimationFrame(tick) }; requestAnimationFrame(tick) })
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', share = 0) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: at.x + dx * share, y: at.y + dy * share }] })
    await touch('touchStart')
    for (let step = 1; step <= 30; step += 1) { await touch('touchMove', step / 30); await page.waitForTimeout(8) }
    if (slow === 1) await page.screenshot({ path: `shots/g-drag-${name}.png` })
    await touch('touchEnd'); await page.waitForTimeout(500)
    const held: unknown = await page.evaluate(() => Reflect.get(window, 'held'))
    console.log('FRAMES', name, `x${String(slow)}`, JSON.stringify(held))
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await session.detach()
  }
  await shot('1-upright', light, () => go('/?view=timeline'))
  await shot('2-upright-day', both, async () => { await go('/?view=timeline'); await openDay() })
  await frames('upright', 0, 120, 1); await frames('upright', 0, -140, 4)
  await shot('3-upright-after', light, async () => { await page.waitForTimeout(100) })
  await page.setViewportSize(SIDE); await page.waitForTimeout(1500)
  await shot('4-side', both, async () => { await go('/?view=timeline'); await openDay() })
  await frames('side', 120, 0, 1); await frames('side', -200, 0, 4)
  await shot('5-side-after', light, async () => { await page.waitForTimeout(100) })
  await page.getByRole('button', { name: he.workspace.focusExit, exact: true }).tap()
  await shot('6-side-out', light, async () => { await page.waitForTimeout(100) })
  await page.setViewportSize(upright)
})
