import { test } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { signOut, waitForSettledScreen } from './support/workspace.ts'
test.use({ actionTimeout: 8_000 })
test('clips', async ({ page }) => {
  test.setTimeout(400_000)
  await setUpPlatoon(page, { asksOnly: true })
  await signOut(page); await enterAsSoldier(page, COMMANDER); await waitForSettledScreen(page)
  const all = page.getByRole('radio', { name: he.screens.whoAll }), me = page.getByRole('radio', { name: he.screens.whoMe })
  await all.tap(); await waitForSettledScreen(page)
  const session = await page.context().newCDPSession(page)
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  let dir = ''
  let count = 0
  session.on('Page.screencastFrame', (frame) => {
    void session.send('Page.screencastFrameAck', { sessionId: frame.sessionId })
    writeFileSync(`${dir}/${String(count).padStart(4, '0')}_${String(Math.round((frame.metadata.timestamp ?? 0) * 1000))}.jpg`, Buffer.from(frame.data, 'base64'))
    count += 1
  })
  const clip = async (name: string, run: () => Promise<void>) => {
    dir = `shots/clip-${name}`; count = 0; mkdirSync(dir, { recursive: true })
    await session.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 824, maxHeight: 1830, everyNthFrame: 1 })
    await page.waitForTimeout(500)
    try { await run() } catch (error) { console.log('MISS', name, String(error).slice(0, 300)) }
    await page.waitForTimeout(700); await session.send('Page.stopScreencast'); await page.waitForTimeout(300)
    console.log('clip', name, String(count))
  }
  const swipe = async (from: number, to: number, y: number, ms: number) => {
    await touch('touchStart', from, y); const steps = Math.round(ms / 16)
    for (let k = 1; k <= steps; k += 1) { await touch('touchMove', from + ((to - from) * k) / steps, y); await page.waitForTimeout(10) }
    await touch('touchEnd')
  }
  const title = page.getByRole('region', { name: he.board.dayPanel }).getByRole('heading', { level: 3 })
  await page.goto('/?view=calendar&day=2026-11-29'); await title.waitFor(); await waitForSettledScreen(page); await page.waitForTimeout(500)
  await page.screenshot({ path: 'shots/p-half.png' })
  await clip('month', async () => {
    for (let n = 0; n < 3; n += 1) { await swipe(110, 320, 640, 320); await page.waitForTimeout(900) }
    for (let n = 0; n < 2; n += 1) { await swipe(320, 110, 640, 220); await page.waitForTimeout(800) }
  })
  await page.goto('/?view=calendar'); await waitForSettledScreen(page); await page.waitForTimeout(700)
  await page.screenshot({ path: 'shots/p-month.png' })
  await clip('own', async () => {
    for (const one of [me, all, me]) { await one.tap(); await page.waitForTimeout(1500) }
  })
  await page.screenshot({ path: 'shots/p-own.png' })
  await page.emulateMedia({ colorScheme: 'dark' }); await all.tap(); await page.waitForTimeout(900); await page.screenshot({ path: 'shots/p-month-dark.png' })
  await page.emulateMedia({ colorScheme: 'light' }); await page.goto('/?view=timeline'); await waitForSettledScreen(page); await page.waitForTimeout(700); await page.screenshot({ path: 'shots/p-gantt.png' })
})
