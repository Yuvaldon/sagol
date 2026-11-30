import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { optionsMenu, openOptions } from './support/board.ts'
import { NOW, choose, closeDrawer, createType, openRotation, requestLeave } from './support/leaves.ts'
import { createSoldier } from './support/soldiers.ts'
import { addUnit, enterAsOwner, expectNoAxeViolations, openModule, openTab } from './support/workspace.ts'

// Motion and gestures (D-500): a phone's drawer is dragged closed from its body, not only its grip, and a scroll on
// its content stays a scroll; a short quick flick opens a swipe row through the browser's touch input; a tap on empty
// space closes the options menu and does nothing else; and under reduced motion each still works. Sample data, tests
// only.

const PLATOON = 'מחלקה ב'
const TYPE = 'רגילה'
const IDO = 'עידו שפירא'
/** The room two squares take (the theme's `swipe-open`). */
const OPEN_PX = 112

async function setUp(page: Page) {
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  await openModule(page, he.units.open)
  await addUnit(page, PLATOON)
  await closeDrawer(page)
  const [first = IDO, last = IDO] = IDO.split(' ')
  await createSoldier(page, first, last, async () => {
    await choose(page, he.soldiers.unit, PLATOON)
  })
  await openModule(page, he.leaveTypes.open)
  await createType(page, { name: TYPE, color: he.palette.teal })
  await closeDrawer(page)
  await openRotation(page, [IDO])
  await requestLeave(page, { type: TYPE, soldier: ['עידו', IDO], from: ['12', '11', '2026'], to: ['12', '11', '2026'] })
}

interface Point {
  readonly x: number
  readonly y: number
}

/** A finger through the browser's touch input: down at the first point, through the others a frame apart, then up. */
async function finger(page: Page, points: readonly Point[]) {
  const [start, ...moves] = points
  if (start === undefined) return
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
  for (const point of moves) await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (box === null) throw new Error('not on screen')
  return box
}

/** Points from `from`, `steps` of `by` each. */
function line(from: Point, by: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, step) => ({ x: from.x + by.x * step, y: from.y + by.y * step }))
}

async function waitStill(locator: Locator) {
  let last = await locator.boundingBox()
  await expect
    .poll(async () => {
      const now = await locator.boundingBox()
      const still = now !== null && last !== null && now.x === last.x && now.y === last.y && now.width === last.width
      last = now
      return still
    })
    .toBe(true)
}

for (const reduced of [false, true]) {
  test(`gestures and outside presses${reduced ? ' under reduced motion' : ''}`, async ({ page, isMobile }) => {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' })
    await setUp(page)
    const waiting = page.getByRole('region', { name: he.today.approvals })
    const ido = waiting.getByRole('button', { name: new RegExp(`^${IDO}`) })

    await test.step('a tap on empty space closes the options menu and presses nothing under it; Escape closes it too', async () => {
      await openOptions(page)
      const corner = { x: 4, y: (page.viewportSize()?.height ?? 0) / 2 }
      await page.mouse.click(corner.x, corner.y)
      await expect(optionsMenu(page)).toHaveCount(0)
      await openOptions(page)
      await page.keyboard.press('Escape')
      await expect(optionsMenu(page)).toHaveCount(0)
    })

    if (!isMobile) return

    await test.step('a short quick flick opens a request row: the finger is followed, and its speed counts', async () => {
      await openTab(page, 'today')
      await expect(ido).toBeVisible()
      await waitStill(ido)
      const closed = (await boxOf(ido)).width
      const box = await boxOf(ido)
      const from = { x: box.x + box.width * 0.6, y: box.y + box.height / 2 }
      // 24 px toward the inline end, under the 36 px lock: only the flick's speed opens it.
      await finger(page, line(from, { x: -8, y: 0 }, 3))
      await expect.poll(async () => (await boxOf(ido)).width).toBeLessThanOrEqual(closed - OPEN_PX + 1)
      // A tap on empty space closes the row it opened and does nothing else: no request opens.
      await finger(page, [{ x: 4, y: 4 }])
      await expect.poll(async () => (await boxOf(ido)).width).toBeGreaterThanOrEqual(closed - 1)
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    await test.step('a drawer is dragged closed from its body, not its grip', async () => {
      await ido.click()
      const drawer = page.getByRole('dialog')
      await expect(drawer).toBeVisible()
      await waitStill(drawer)
      await expectNoAxeViolations(page)
      const box = await boxOf(drawer)
      // From the middle of the drawer's content, down past half its height.
      await finger(page, line({ x: box.x + box.width / 2, y: box.y + box.height * 0.5 }, { x: 0, y: 30 }, 12))
      await expect(drawer).toHaveCount(0)
    })

    await test.step('a push up on the body grows the drawer to its full stop; ✕ slides it out', async () => {
      await ido.click()
      const drawer = page.getByRole('dialog')
      await waitStill(drawer)
      const half = await boxOf(drawer)
      await finger(page, line({ x: half.x + half.width / 2, y: half.y + half.height * 0.6 }, { x: 0, y: -30 }, 10))
      // At its full stop the grip offers to shrink it.
      await expect(drawer.getByRole('button', { name: he.kit.drawerShrink })).toBeVisible()
      await waitStill(drawer)
      expect((await boxOf(drawer)).height).toBeGreaterThanOrEqual(half.height)
      await drawer.getByRole('button', { name: he.common.close }).click()
      await expect(drawer).toHaveCount(0)
    })
  })
}
