import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NOW, closeDrawer, createType, openRotationInNewUnit, requestLeave } from './support/leaves.ts'
import { OWNER, enterAsOwner, expectNoAxeViolations, openTab, waitForSettledScreen } from './support/workspace.ts'

// The calendar's split and the timeline's pinch (D-501), on a phone of 412×915 as the owner's: the month fills the
// screen with no drawer; a tap on the selected day splits it, the month shrinking while the day's panel grows in below
// it, through frames in between; a tap on it again, a pull down on the panel, Escape and the back button each close it,
// the month growing back. With the view fan open, the options button is gone. Two fingers scale the timeline's days on
// every move and settle on a range. Again under reduced motion, where the split only fades. RTL, with axe. Sample data,
// tests only.

const PHONE = { width: 412, height: 915 }
const FRAME_S = 1 / 60

interface Point {
  readonly x: number
  readonly y: number
}

/** Fingers through the browser's touch input, one frame apart: each step names where every finger is. */
async function fingers(page: Page, steps: readonly (readonly Point[])[]) {
  const [start, ...moves] = steps
  if (start === undefined) return
  const session = await page.context().newCDPSession(page)
  const begin = Date.now() / 1000
  let frame = 0
  const at = () => begin + FRAME_S * frame++
  const points = (step: readonly Point[]) => step.map((point, id) => ({ ...point, id }))
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(start), timestamp: at() })
  for (const step of moves) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(step), timestamp: at() })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: at() })
  await session.detach()
}

async function heightOf(locator: Locator): Promise<number> {
  const box = await locator.boundingBox()
  return box?.height ?? 0
}

/** The month's height on each animation frame for `ms`, read in the page. */
async function heightsFor(page: Page, locator: Locator, ms: number): Promise<number[]> {
  const handle = await locator.elementHandle()
  if (handle === null) throw new Error('no month')
  return page.evaluate(
    ([element, duration]) =>
      new Promise<number[]>((resolve) => {
        const seen: number[] = []
        const end = performance.now() + duration
        const tick = () => {
          seen.push(Math.round(element.getBoundingClientRect().height))
          if (performance.now() < end) requestAnimationFrame(tick)
          else resolve(seen)
        }
        requestAnimationFrame(tick)
      }),
    [handle, ms] as const,
  )
}

async function setUp(page: Page) {
  await page.setViewportSize(PHONE)
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  await openRotationInNewUnit(page, [OWNER.name])
  await page.goto('/?panel=leave_types')
  await createType(page, { name: 'רגילה', color: he.palette.teal })
  await closeDrawer(page)
  await requestLeave(page, { type: 'רגילה', from: ['10', '11', '2026'], to: ['12', '11', '2026'], approveNow: true })
}

for (const reduced of [false, true]) {
  test(`a phone: the calendar splits for its day, and the timeline pinches${reduced ? ' under reduced motion' : ''}`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'the phone board')
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
    await setUp(page)
    const month = page.getByRole('region', { name: he.engines.calendarLabel })
    const today = month.getByRole('button', { name: /11 בנובמבר 2026/ })
    const panel = page.getByRole('region', { name: he.board.dayPanel })

    let full = 0
    await test.step('the month fills the screen, with no drawer under it', async () => {
      await openTab(page, 'board')
      await expect(month).toBeVisible()
      await waitForSettledScreen(page)
      await expect(panel).toBeHidden()
      await expect(today).toHaveAttribute('aria-expanded', 'false')
      full = await heightOf(month)
      expect(full).toBeGreaterThan(PHONE.height / 2)
    })

    await test.step('a tap on the selected day splits the screen: the month shrinks while the panel grows', async () => {
      const frames = heightsFor(page, month, 600)
      await today.click()
      const seen = await frames
      await expect(today).toHaveAttribute('aria-expanded', 'true')
      await expect(panel).toBeVisible()
      await expect(panel.getByRole('heading', { name: /11/ })).toBeVisible()
      await waitForSettledScreen(page)
      const split = await heightOf(month)
      expect(split).toBeLessThan(full * 0.7)
      // One motion: the month passes through heights between full and split, and never grows on the way.
      const between = seen.filter((height) => height < full - 4 && height > split + 4)
      if (reduced) expect(between).toEqual([])
      else expect(between.length).toBeGreaterThan(1)
      for (let index = 1; index < seen.length; index += 1) expect(seen[index] ?? 0).toBeLessThanOrEqual((seen[index - 1] ?? 0) + 1)
      await expectNoAxeViolations(page)
    })

    await test.step('another day moves the selection and keeps the split; the selected day again closes it', async () => {
      await month.getByRole('button', { name: /12 בנובמבר 2026/ }).click()
      await expect(page).toHaveURL(/day=2026-11-12/)
      await expect(panel.getByRole('heading', { name: /12/ })).toBeVisible()
      await month.getByRole('button', { name: /12 בנובמבר 2026/ }).click()
      await expect(panel).toBeHidden()
      await waitForSettledScreen(page)
      expect(Math.abs((await heightOf(month)) - full)).toBeLessThanOrEqual(1)
    })

    await test.step('a pull down on the panel closes it, the month growing back', async () => {
      const day = month.getByRole('button', { name: /12 בנובמבר 2026/ })
      await day.click()
      await expect(panel).toBeVisible()
      await waitForSettledScreen(page)
      const box = await panel.boundingBox()
      if (box === null) throw new Error('no panel')
      const x = box.x + box.width / 2
      const y = box.y + 40
      await fingers(
        page,
        Array.from({ length: 13 }, (_, step) => [{ x, y: y + step * 20 }]),
      )
      await expect(panel).toBeHidden()
      await waitForSettledScreen(page)
      expect(Math.abs((await heightOf(month)) - full)).toBeLessThanOrEqual(1)
    })

    await test.step('Escape and the back button close it too, and the back button leaves nothing else', async () => {
      const day = month.getByRole('button', { name: /12 בנובמבר 2026/ })
      await day.click()
      await expect(panel).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(panel).toBeHidden()
      await day.click()
      await expect(panel).toBeVisible()
      await page.goBack()
      await expect(panel).toBeHidden()
      await expect(month).toBeVisible()
      await expect(page).toHaveURL(/day=2026-11-12/)
    })

    await test.step('with the view fan open the capsule holds only views; folded, the options are back', async () => {
      const options = page.getByRole('button', { name: new RegExp(`^${he.board.options}`) })
      await expect(options).toBeVisible()
      await page.getByRole('button', { name: he.workspace.view, exact: true }).click()
      const fan = page.getByRole('group', { name: he.board.fan })
      await expect(fan).toBeVisible()
      await expect(options).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(fan).toBeHidden()
      await expect(options).toBeVisible()
    })

    await test.step('two fingers together scale the days with them, and the release settles on the month', async () => {
      await page.goto('/?view=timeline&day=2026-11-11')
      const timeline = page.getByRole('region', { name: he.timeline.label })
      await expect(timeline).toBeVisible()
      await waitForSettledScreen(page)
      const header = timeline.getByRole('group', { name: he.board.days })
      const dayWidth = async () => (await header.getByRole('button').first().boundingBox())?.width ?? 0
      const week = await dayWidth()
      const box = await timeline.boundingBox()
      if (box === null) throw new Error('no timeline')
      const y = box.y + box.height / 2
      const x = box.x + 140
      const widths: number[] = []
      const session = await page.context().newCDPSession(page)
      const spread = (gap: number) => [
        { x: x - gap, y, id: 0 },
        { x: x + gap, y, id: 1 },
      ]
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: spread(120) })
      for (let step = 1; step <= 6; step += 1) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: spread(120 - step * 10) })
        widths.push(await dayWidth())
      }
      // Still under the fingers: the range has not changed yet, and the days narrowed step by step.
      await expect(page).not.toHaveURL(/range=month/)
      for (let index = 1; index < widths.length; index += 1) expect(widths[index] ?? 0).toBeLessThan((widths[index - 1] ?? 0) + 0.5)
      expect(widths.filter((width) => width < week - 1 && width > 24 + 1).length).toBeGreaterThan(1)
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await session.detach()
      await expect(page).toHaveURL(/range=month/)
      await expect(header.getByRole('button')).toHaveCount(30)
      await waitForSettledScreen(page)
      expect(Math.round(await dayWidth())).toBe(24)
    })
  })
}
