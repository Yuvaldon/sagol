import { expect, test, type CDPSession, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, navigation, waitForSettledScreen } from './support/workspace.ts'

// The quick answer on a row with no ground of its own (D-568), seen while the finger is still down, as a person sees it: the
// answers come in as far as they are uncovered, nothing is ever drawn over anything else, and the words never jump. In every
// list of the pilot's two screens that has it. Sample data, tests only.

const SETUP_MS = 120_000
/** The farthest a word may move while the finger moves one pixel. */
const STEP = 6

interface Box {
  readonly left: number
  readonly right: number
}

interface Frame {
  readonly seen: readonly (Box & { readonly name: string; readonly opacity: number })[]
  readonly sign: Box | null
  readonly days: number | null
}

/** What stands in a row now: its answers, as much as they can be seen, its sign and where its days begin. */
function frameOf(row: Locator): Promise<Frame> {
  return row.evaluate((element) => {
    const whole = element.closest('.touch-pan-y')
    if (whole === null) throw new Error('no row')
    const boxOf = (part: Element): Box => {
      const { left, right } = part.getBoundingClientRect()
      return { left, right }
    }
    const shown = (part: Element) => {
      let opacity = 1
      for (let at: Element | null = part; at !== null && at !== whole.parentElement; at = at.parentElement) opacity *= Number(getComputedStyle(at).opacity)
      return opacity
    }
    const sign = element.querySelector('.swipe-end svg')
    const days = element.querySelector('.tabular-nums > :last-child')
    return {
      seen: [...whole.querySelectorAll('button')].filter((button) => button !== element).map((button) => ({ name: button.getAttribute('aria-label') ?? '', opacity: shown(button), ...boxOf(button) })),
      sign: sign === null || shown(sign) < 0.02 ? null : boxOf(sign),
      days: days === null ? null : days.getBoundingClientRect().right,
    }
  })
}

const touch = (session: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0, at?: number) =>
  session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }], ...(at === undefined ? {} : { timestamp: at }) })

/** Drags a row's end by `to` pixels and reads it on the way; the finger stays down. */
async function pushed(page: Page, session: CDPSession, row: Locator, to: number) {
  const box = await row.boundingBox()
  if (box === null) throw new Error('no row')
  const at = { x: box.x + 120, y: box.y + box.height / 2 }
  await touch(session, 'touchStart', at.x, at.y)
  const frames: Frame[] = []
  for (let moved = 4; moved <= to; moved += 4) {
    await touch(session, 'touchMove', at.x + moved, at.y)
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    frames.push(await frameOf(row))
  }
  return { frames, at }
}

function expectNothingOverAnything(frames: readonly Frame[]) {
  let days: number | null = null
  for (const [index, { seen, sign, days: now }] of frames.entries()) {
    const visible = seen.filter((answer) => answer.opacity > 0.02)
    const parts = [...visible, ...(sign === null ? [] : [{ ...sign, name: 'sign' }])].toSorted((a, b) => a.left - b.left)
    for (const [place, part] of parts.entries()) {
      const next = parts[place + 1]
      if (next !== undefined) expect(part.right, `frame ${String(index)}: ${part.name} over ${next.name}`).toBeLessThanOrEqual(next.left + 0.5)
    }
    if (now !== null && days !== null) expect(Math.abs(now - days), `frame ${String(index)}: the days jump`).toBeLessThanOrEqual(4 * STEP)
    days = now
  }
}

test.use({ actionTimeout: 8_000 })

test('a quick answer comes in with the finger, in every list', async ({ page }) => {
  test.setTimeout(SETUP_MS + 120_000)
  await setUpPlatoon(page)
  const session = await page.context().newCDPSession(page)
  const main = page.getByRole('main')
  const waiting = (scope: Locator) => scope.locator('[data-request]').filter({ hasText: 'יואב דהן' }).first()

  const swipes = async (row: Locator) => {
    await waitForSettledScreen(page)
    const { frames, at } = await pushed(page, session, row, 124)
    expect(frames.length).toBeGreaterThan(20)
    expectNothingOverAnything(frames)
    const reject = (frame: Frame | undefined) => frame?.seen.find((answer) => answer.name.startsWith(he.leaves.reject))
    // At the start the first is on its way, and at the end both are whole.
    expect(reject(frames[3])?.opacity ?? 1).toBeLessThan(0.95)
    expect(frames.at(-1)?.seen.map((answer) => Math.round(answer.opacity * 100))).toEqual([100, 100])
    // Back with the same finger: it closes, and nothing was answered.
    for (const moved of [90, 60, 30, 8]) await touch(session, 'touchMove', at.x + moved, at.y)
    await page.waitForTimeout(150)
    await touch(session, 'touchEnd')
    await waitForSettledScreen(page)
    expect((await frameOf(row)).seen.every((answer) => answer.opacity === 0)).toBe(true)
    await expect(row).toBeVisible()
  }

  await test.step('the requests', async () => {
    await navigation(page).getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap()
    await swipes(waiting(main))
  })

  await test.step('a quick one opens the row, and the press that follows answers', async () => {
    const row = waiting(main)
    const box = await row.boundingBox()
    if (box === null) throw new Error('no row')
    const [x, y] = [box.x + 120, box.y + box.height / 2]
    // The times of a real flick, a frame apart, however long the machine takes to send them.
    const began = Date.now() / 1000
    await touch(session, 'touchStart', x, y, began)
    for (const [index, moved] of [12, 28, 44].entries()) await touch(session, 'touchMove', x + moved, y, began + (index + 1) * 0.016)
    await touch(session, 'touchEnd', 0, 0, began + 0.056)
    await waitForSettledScreen(page)
    await expect(page.getByRole('button', { name: `${he.leaves.reject} יואב דהן` })).toBeVisible()
    await expectNoAxeViolations(page)
    await main.getByRole('button', { name: `${he.leaves.reject} יואב דהן` }).tap()
    await expect(main.locator('[data-answered="reject"]').filter({ hasText: 'יואב דהן' })).toBeVisible()
    await main.getByRole('button', { name: he.common.cancel, exact: true }).tap()
    await expect(waiting(main)).toBeVisible()
  })

  await test.step('the day of the calendar', async () => {
    await page.goto('/?tab=board&view=calendar&day=2026-11-13')
    await swipes(waiting(page.getByRole('region', { name: he.board.dayPanel })))
  })

  await test.step('the movements', async () => {
    await page.goto('/?tab=board&view=list')
    await swipes(waiting(main))
  })

  await session.detach()
})
