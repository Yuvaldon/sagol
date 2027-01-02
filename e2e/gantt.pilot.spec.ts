import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { drawer } from './support/leaves.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag, pinch, type Point } from './support/touch.ts'
import { expectNoAxeViolations, navigation, waitForSettledScreen } from './support/workspace.ts'

// The new timeline of a phone and the bar under it (D-511, D-512, D-513), with a platoon of 18 and a finger: whole days however it is left, names
// whole and of one size, a head that covers what passes under it, marks that open nothing, and presses that open only
// what there is to do. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
/** A scroll, the browser's own stop and the board's, or a pinch and its settling, are over by then. */
const REST_MS = 900
/** Two places closer than this are one: a scroll rests on whole device pixels. */
const NEAR_PX = 1

const board = (page: Page) => page.getByRole('region', { name: he.timeline.label })
const days = (page: Page) => board(page).getByRole('group', { name: he.board.days })
const date = (page: Page, name: RegExp) => days(page).getByRole('button', { name })
const nameOf = (page: Page, name: string) => board(page).getByRole('button', { name: new RegExp(`^${name}`) })
const row = (page: Page, name: string) => board(page).getByRole('group', { name, exact: true })
const form = (page: Page) => page.getByRole('heading', { name: he.leaves.newTitle })

async function openTimeline(page: Page) {
  await page.goto('/?tab=board&view=timeline')
  await expect(nameOf(page, 'נועם לוי')).toBeVisible()
  await waitForSettledScreen(page)
}

/** Where the board stands, read off the screen. */
async function standing(page: Page) {
  await page.waitForTimeout(REST_MS)
  return board(page).evaluate((element) => {
    const style = getComputedStyle(element)
    const day = parseFloat(style.getPropertyValue('--day'))
    const names = parseFloat(style.getPropertyValue('--names'))
    const box = element.getBoundingClientRect()
    const labels = [...element.querySelectorAll('[data-row-name]')]
    return {
      day,
      count: (element.clientWidth - names) / day,
      offset: Math.abs(element.scrollLeft),
      top: element.scrollTop,
      sizes: [...new Set(labels.map((label) => getComputedStyle(label).fontSize))],
      cut: labels.filter((label) => label.getBoundingClientRect().left < box.right - names - 0.5).map((label) => label.textContent),
      sideways: document.documentElement.scrollWidth > window.innerWidth,
    }
  })
}

/** Whole days: as many as fit, from the first pixel after the names to the edge of the screen. */
async function expectWholeDays(page: Page, count?: number) {
  const at = await standing(page)
  expect(Math.abs(at.count - Math.round(at.count)) * at.day).toBeLessThan(NEAR_PX)
  expect(Math.abs(at.offset / at.day - Math.round(at.offset / at.day)) * at.day).toBeLessThan(NEAR_PX)
  if (count !== undefined) expect(Math.round(at.count)).toBe(count)
  expect(at.sizes).toHaveLength(1)
  expect(at.cut).toEqual([])
  expect(at.sideways).toBe(false)
  return at
}

/** The dates a person sees beside the names, by where they are drawn: each one whole, or not counted as whole. */
async function drawnDates(page: Page) {
  await page.waitForTimeout(REST_MS)
  return board(page).evaluate((element, group) => {
    const box = element.getBoundingClientRect()
    const name = element.querySelector('[data-row-name]')?.closest('button, [class*=sticky]')
    if (name === null || name === undefined) throw new Error('no names')
    const edge = name.getBoundingClientRect().left
    const dates = [...element.querySelectorAll(`[role=group][aria-label="${group}"] button`)].map((date) => date.getBoundingClientRect())
    const seen = dates.filter((date) => Math.min(date.right, edge) - Math.max(date.left, box.left) > 1)
    return { seen: seen.length, whole: seen.filter((date) => date.left >= box.left - 1 && date.right <= edge + 1).length }
  }, he.board.days)
}

/** Nothing opened, and nothing was marked. */
async function expectNothingPressed(page: Page) {
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(board(page).getByRole('button', { pressed: true })).toHaveCount(0)
}

/** Where the bar's buttons in sight stand: the middle of each, in whole pixels, and the bar's own height and top. */
async function barPlaces(page: Page) {
  return navigation(page).evaluate((bar) => {
    const buttons = [...bar.querySelectorAll('button')].filter((button) => getComputedStyle(button).visibility === 'visible').map((button) => button.getBoundingClientRect())
    return {
      middles: buttons.map((box) => [Math.round(box.left + box.width / 2), Math.round(box.top + box.height / 2)]),
      height: Math.round(buttons[0]?.height ?? 0),
      top: Math.round(Math.min(...buttons.map((box) => box.top))),
    }
  })
}

async function middle(page: Page): Promise<Point> {
  const box = await board(page).boundingBox()
  if (box === null) throw new Error('no board')
  return { x: box.x + box.width * 0.36, y: box.y + box.height * 0.45 }
}

/** A finger on a day of a soldier's row. */
async function pressDay(page: Page, soldier: string, day: RegExp) {
  const column = await date(page, day).boundingBox()
  const line = await row(page, soldier).boundingBox()
  if (column === null || line === null) throw new Error('not on the screen')
  await page.touchscreen.tap(column.x + column.width / 2, line.y + line.height / 2)
}

async function closeWhatOpened(page: Page) {
  await drawer(page).getByRole('button', { name: he.common.close }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await waitForSettledScreen(page)
}

test.use({ actionTimeout: 8_000 })

test('the timeline of a phone: whole days, marks that open nothing, and what a press opens', async ({ page }) => {
  test.setTimeout(SETUP_MS + 480_000)
  await setUpPlatoon(page)

  await test.step('it opens on whole days on every phone, names whole and of one size', async () => {
    for (const [width, height] of [[360, 780], [390, 844], [430, 932]] as const) {
      await page.setViewportSize({ width, height })
      await openTimeline(page)
      await expectWholeDays(page)
      await expect(date(page, /11 בנובמבר/)).toBeInViewport()
    }
    await expectNoAxeViolations(page)
  })

  await test.step('a bar is seventy hundredths of what it was, and an approved leave and what waits are as high, each with its own ground and its line (D-539, D-592)', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openTimeline(page)
    const look = (sign: string) => board(page).locator(sign).first().evaluate((element) => ({ height: Math.round(element.getBoundingClientRect().height), fill: getComputedStyle(element).backgroundColor, edge: getComputedStyle(element).borderStyle, ink: getComputedStyle(element).color }))
    for (const [size, bar] of [[he.board.rowSizes.regular, 16], [he.board.rowSizes.roomy, 18], [he.board.rowSizes.dense, 14]] as const) {
      await page.getByRole('button', { name: he.board.options, exact: true }).tap()
      await page.getByText(size, { exact: true }).tap()
      await page.keyboard.press('Escape')
      await waitForSettledScreen(page)
      const [present, approved, waits] = [await look('[data-present]'), await look('[data-sign="reason"]'), await look('[data-sign="waiting"]')]
      expect([present.height, approved.height, waits.height], size).toEqual([bar, bar, bar])
      expect(new Set([present.fill, approved.fill, waits.fill]).size).toBe(3)
      expect([approved.edge, waits.edge]).not.toContain('dashed')
      expect(approved.ink).toBe(waits.ink)
      expect([(await look('[data-sign="reason"] > :first-child')).fill, (await look('[data-sign="waiting"] > :first-child')).fill]).toEqual(['rgb(15, 157, 111)', 'rgb(232, 142, 18)'])
    }
  })

  await test.step('a shorter range from the options keeps today in sight (D-539)', async () => {
    const span = async (name: string) => {
      await page.getByRole('button', { name: he.board.options, exact: true }).tap()
      await page.getByText(name, { exact: true }).tap()
      await page.keyboard.press('Escape')
      await waitForSettledScreen(page)
    }
    await span(he.workspace.ranges.week)
    await expectWholeDays(page, 7)
    await span(he.workspace.ranges.three_days)
    await expectWholeDays(page, 3)
    await expect(board(page).locator('[data-today-line]').first()).toBeInViewport()
    await openTimeline(page)
  })

  await test.step('a thin line stands between every two days in every range, over the dates too, and no edge of the board fades (D-539)', async () => {
    const at = await middle(page)
    for (const [from, to, count] of [[60, 320, 3], [320, 40, 14]] as const) {
      await pinch(page, at, from, to)
      await expectWholeDays(page, count)
      const lines = await board(page).evaluate((element, group) => {
        const head = element.querySelector(`[role=group][aria-label="${group}"]`)
        const all = [...element.querySelectorAll('[data-day-start]')].filter((line) => getComputedStyle(line).opacity !== '0' && Math.round(line.getBoundingClientRect().width) === 1)
        const box = element.getBoundingClientRect()
        const inSight = all.filter((line) => line.getBoundingClientRect().left >= box.left && line.getBoundingClientRect().right <= box.right)
        return { head: inSight.filter((line) => head?.contains(line)).length, rows: inSight.filter((line) => head?.contains(line) !== true).length, faded: [...element.querySelectorAll('*')].some((each) => getComputedStyle(each).maskImage !== 'none') }
      }, he.board.days)
      expect(lines.head).toBeGreaterThanOrEqual(count)
      expect(lines.rows).toBe(lines.head)
      expect(lines.faded).toBe(false)
    }
    await openTimeline(page)
  })

  await test.step('a finger drags the days: they stop on a whole one, and the end of a scroll presses nothing', async () => {
    const { x, y } = await middle(page)
    const before = await expectWholeDays(page)
    await drag(page, { x, y }, { x: x + 95, y }, { hold: 120 })
    const slow = await expectWholeDays(page)
    expect(slow.offset).toBeGreaterThan(before.offset)
    await drag(page, { x: x + 40, y }, { x: x - 160, y }, { steps: 5 })
    expect((await expectWholeDays(page)).offset).toBeLessThan(slow.offset)
    await expectNothingPressed(page)
  })

  await test.step('a swipe glides and never goes past as many days as are in sight, moves one way alone, and not at all from the names (D-561)', async () => {
    const { x, y } = await middle(page)
    await pinch(page, { x, y }, 60, 320)
    await pinch(page, { x, y }, 240, 110)
    await openTimeline(page)
    const inDays = async () => {
      const at = await expectWholeDays(page)
      return { first: Math.round(at.offset / at.day), count: Math.round(at.count), top: at.top }
    }
    const box = await board(page).boundingBox()
    if (box === null) throw new Error('no board')
    const swipe = (from: number, to: number) => drag(page, { x: box.x + box.width * from, y }, { x: box.x + box.width * to, y }, { steps: 4 })
    await page.getByRole('button', { name: he.board.options, exact: true }).tap()
    await page.getByText(he.workspace.ranges.week, { exact: true }).tap()
    await page.keyboard.press('Escape')
    await waitForSettledScreen(page)
    const start = await inDays()
    expect(start.count).toBe(7)
    await swipe(0.05, 0.62)
    const far = await inDays()
    expect(far.first - start.first).toBeGreaterThan(3)
    expect(far.first - start.first).toBeLessThanOrEqual(7)
    // From the days themselves: the names begin right after them.
    await swipe(0.55, 0.05)
    const back = await inDays()
    await swipe(0.55, 0.05)
    const again = await inDays()
    const stops = JSON.stringify([start.first, far.first, back.first, again.first])
    for (const moved of [far.first - back.first, back.first - again.first]) {
      expect(moved, stops).toBeGreaterThan(2)
      expect(moved, stops).toBeLessThanOrEqual(7)
    }
    // Mostly up, and a good way sideways: only the list moves.
    await page.setViewportSize({ width: 360, height: 640 })
    await openTimeline(page)
    const before = await inDays()
    await drag(page, { x: 60, y: 480 }, { x: 150, y: 250 }, { hold: 120 })
    const down = await inDays()
    expect(down.first).toBe(before.first)
    expect(down.top).toBeGreaterThan(50)
    // Mostly sideways: only the days.
    await drag(page, { x: 30, y: 300 }, { x: 200, y: 360 }, { hold: 120 })
    const across = await inDays()
    expect(across.top).toBe(down.top)
    expect(across.first).toBeGreaterThan(down.first)
    // A finger that came down on a name.
    await drag(page, { x: 340, y: 300 }, { x: 120, y: 310 }, { hold: 120 })
    expect(await inDays()).toEqual(across)
    await expectNothingPressed(page)
    await page.setViewportSize({ width: 430, height: 932 })
    await openTimeline(page)
  })

  await test.step('a word over the names says how many days are in sight, while two fingers still move them (D-563, D-596)', async () => {
    const over = page.getByRole('group', { name: he.board.days })
    await expect(page.getByRole('button', { name: new RegExp(`${he.board.jump}$`) })).not.toContainText(he.workspace.ranges.two_weeks)
    await expect(over).toContainText(he.workspace.ranges.two_weeks)
    const { x, y } = await middle(page)
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', wide: number) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x - wide, y, id: 0 }, { x: x + wide, y, id: 1 }] })
    await touch('touchStart', 40)
    for (const wide of [44, 50, 56, 62]) await touch('touchMove', wide)
    await expect(over).toContainText(/(9|10) ימים/)
    await touch('touchEnd', 0)
    await session.detach()
    const { count } = await expectWholeDays(page)
    await expect(over).toContainText(`${String(Math.round(count))} ימים`)
    await openTimeline(page)
  })

  await test.step('two fingers: any number of whole days, from three to two weeks, and nothing opens (D-539)', async () => {
    const at = await middle(page)
    await pinch(page, at, 60, 320)
    await expectWholeDays(page, 3)
    await pinch(page, at, 220, 150)
    const between = await expectWholeDays(page)
    expect(Math.round(between.count)).toBeGreaterThan(3)
    await pinch(page, at, 320, 40)
    await expectWholeDays(page, 14)
    await expectNothingPressed(page)
  })

  await test.step('the number of days asked for is the number seen, on every phone, before and after a scroll of a day', async () => {
    for (const [width, height] of [[320, 640], [360, 780], [390, 844], [412, 915], [430, 932]] as const) {
      await page.setViewportSize({ width, height })
      await openTimeline(page)
      for (const [from, to] of [[60, 320], [220, 150], [220, 160]] as const) {
        const at = await middle(page)
        await pinch(page, at, from, to)
        const { count, day } = await expectWholeDays(page, from < to ? 3 : undefined)
        const asked = Math.round(count)
        expect(await drawnDates(page), `${String(asked)} days at ${String(width)}`).toEqual({ seen: asked, whole: asked })
        const before = await expectWholeDays(page)
        // The browser keeps the first pixels of a drag for itself.
        await drag(page, at, { x: at.x + day + 20, y: at.y }, { hold: 120 })
        expect((await expectWholeDays(page)).offset).toBeGreaterThan(before.offset)
        expect(await drawnDates(page), `${String(asked)} days at ${String(width)}, scrolled`).toEqual({ seen: asked, whole: asked })
      }
      await expectNothingPressed(page)
    }
    await page.setViewportSize({ width: 430, height: 932 })
  })

  await test.step('the phone turned and turned back keeps whole days, and the bars return with it', async () => {
    await openTimeline(page)
    const upright = await expectWholeDays(page)
    await page.setViewportSize({ width: 932, height: 430 })
    await expectWholeDays(page, 28)
    await expect(navigation(page)).toHaveCount(0)
    await page.setViewportSize({ width: 430, height: 932 })
    expect(Math.round((await expectWholeDays(page)).count)).toBe(Math.round(upright.count))
    await expect(navigation(page)).toBeVisible()
  })

  await test.step('a name and a date only mark, a second press clears, and "+" fills what is marked', async () => {
    await nameOf(page, 'יואב דהן').tap()
    await expect(nameOf(page, 'יואב דהן')).toHaveAttribute('aria-pressed', 'true')
    await date(page, /18 בנובמבר/).tap()
    await expect(date(page, /18 בנובמבר/)).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expectWholeDays(page)
    // He is at home on the 18th, so the form takes the soldier alone; on the 21st he is present, and it takes both.
    await page.getByRole('button', { name: he.leaves.new, exact: true }).tap()
    await expect(form(page)).toBeVisible()
    await expect(drawer(page).getByRole('combobox', { name: he.leaves.soldier })).toHaveValue('יואב דהן')
    await expect(page).not.toHaveURL(/start_date/)
    await closeWhatOpened(page)
    await date(page, /21 בנובמבר/).tap()
    await page.getByRole('button', { name: he.leaves.new, exact: true }).tap()
    await expect(form(page)).toBeVisible()
    await expect(page).toHaveURL(/start_date%22%3A%222026-11-21/)
    await closeWhatOpened(page)
    await date(page, /21 בנובמבר/).tap()
    await nameOf(page, 'יואב דהן').tap()
    await expectNothingPressed(page)
  })

  await test.step('a date is marked and cleared the same way each time, and no press on it moves the board', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openTimeline(page)
    const pressed = date(page, /18 בנובמבר/)
    const twice = async (press: () => Promise<void>) => {
      const { offset } = await expectWholeDays(page)
      // In sight before the first press: otherwise the test itself scrolls to it, and a press that ends a scroll is none.
      await expect(pressed).toBeInViewport({ ratio: 1 })
      for (const marked of ['true', 'false', 'true', 'false']) {
        await press()
        await expect(pressed).toHaveAttribute('aria-pressed', marked)
        expect((await expectWholeDays(page)).offset).toBe(offset)
      }
      await expectNothingPressed(page)
    }
    const spot = async () => {
      const box = await pressed.boundingBox()
      if (box === null) throw new Error('no date')
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    await twice(async () => { await pressed.tap() })
    // A finger is never still: a few pixels on the way are still a press.
    await twice(async () => {
      const from = await spot()
      await drag(page, from, { x: from.x + 5, y: from.y + 4 }, { steps: 3 })
    })
    const at = await middle(page)
    const { day } = await expectWholeDays(page)
    await drag(page, at, { x: at.x + day + 20, y: at.y }, { hold: 120 })
    await twice(async () => { await pressed.tap() })
    await pinch(page, at, 220, 160)
    await twice(async () => { await pressed.tap() })
    await pinch(page, at, 60, 320)
    await expectWholeDays(page, 3)
    await pressed.scrollIntoViewIfNeeded()
    await twice(async () => { await pressed.tap() })
  })

  await test.step('where a marked name and a marked date meet stands out, and only there', async () => {
    await openTimeline(page)
    const crossing = board(page).locator('[data-crossing]')
    await nameOf(page, 'יואב דהן').tap()
    await expect(crossing).toHaveCount(0)
    await date(page, /18 בנובמבר/).tap()
    const [cell, column, line] = [await crossing.boundingBox(), await date(page, /18 בנובמבר/).boundingBox(), await row(page, 'יואב דהן').boundingBox()]
    if (cell === null || column === null || line === null) throw new Error('no crossing')
    expect(Math.abs(cell.x - column.x)).toBeLessThan(NEAR_PX)
    expect(Math.abs(cell.y - line.y)).toBeLessThan(NEAR_PX)
    await expect(crossing).toHaveCSS('border-top-style', 'solid')
    await nameOf(page, 'יואב דהן').tap()
    await expect(crossing).toHaveCount(0)
    await date(page, /18 בנובמבר/).tap()
    await expectNothingPressed(page)
  })

  await test.step('a marked date says who is present and who is away, and shows only them', async () => {
    const side = (name: string) => page.getByRole('button', { name: new RegExp(`^${name}, \\d+$`) })
    const [present, away] = [side(he.presence.present), side(he.presence.absent)]
    const count = async (pill: typeof present) => Number((await pill.getAttribute('aria-label'))?.split(', ')[1])
    const names = board(page).locator('[data-row-name]')
    await page.setViewportSize({ width: 320, height: 640 })
    await openTimeline(page)
    const listed = await names.count()
    await expect(present).toHaveCount(0)
    await date(page, /18 בנובמבר/).tap()
    const [here, gone] = [await count(present), await count(away)]
    expect(here + gone).toBe(listed)
    expect(Math.min(here, gone)).toBeGreaterThan(0)
    // Both fit beside the month, "today" and the options on the narrowest phone, each a full target.
    for (const control of [present, away, page.getByRole('button', { name: `${he.workspace.today} 11`, exact: true }), page.getByRole('button', { name: he.board.options, exact: true })]) {
      const box = await control.boundingBox()
      if (box === null) throw new Error('no control')
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
      expect(box.x).toBeGreaterThanOrEqual(0)
    }
    await expectNoAxeViolations(page)
    const { offset } = await expectWholeDays(page)
    const colors = async () => page.locator('[data-side]').evaluateAll((pills) => pills.map((pill) => [getComputedStyle(pill).backgroundColor, getComputedStyle(pill).color, getComputedStyle(pill).opacity]))
    const unpressed = await colors()
    await away.tap()
    await expect(names).toHaveCount(gone)
    await expect(nameOf(page, 'יואב דהן')).toBeVisible()
    await expect(away).toHaveAttribute('aria-pressed', 'true')
    // A press changes no color: the ring alone says which one is chosen (D-527).
    expect(await colors()).toEqual(unpressed)
    await expectNoAxeViolations(page)
    await present.tap()
    await expect(names).toHaveCount(here)
    await expect(nameOf(page, 'יואב דהן')).toHaveCount(0)
    await expect(away).toHaveAttribute('aria-pressed', 'false')
    expect((await expectWholeDays(page)).offset).toBe(offset)
    // It goes by the marked date, wherever the board is scrolled to.
    for (let turn = 0; turn < 3; turn += 1) {
      await board(page).evaluate((element) => { element.scrollTo({ left: -element.scrollWidth }) })
      await page.waitForTimeout(REST_MS)
    }
    await expect(names).toHaveCount(here)
    expect([await count(present), await count(away)]).toEqual([here, gone])
    await present.tap()
    await expect(names).toHaveCount(listed)
    // The mark goes, and with it the numbers and what they show.
    await openTimeline(page)
    await date(page, /18 בנובמבר/).tap()
    await away.tap()
    await expect(names).toHaveCount(gone)
    await date(page, /18 בנובמבר/).tap()
    await expect(present).toHaveCount(0)
    await expect(names).toHaveCount(listed)
    await page.setViewportSize({ width: 390, height: 844 })
  })

  await test.step('the names, the dates and their ground stay in place over all the days, both ways, at every row size', async () => {
    const places = () =>
      board(page).evaluate((element, group) => {
        const box = element.getBoundingClientRect()
        const names = parseFloat(getComputedStyle(element).getPropertyValue('--names'))
        const head = element.querySelector(`[role=group][aria-label="${group}"]`)
        if (head === null) throw new Error('no dates')
        const top = head.getBoundingClientRect()
        const under = (x: number, y: number) => document.elementFromPoint(x, y)
        // The names in sight, by their own column: every one stands against the edge of the screen.
        const columns = [...element.querySelectorAll('[data-row-name]')].flatMap((name) => {
          const at = name.closest('button')?.getBoundingClientRect()
          return at === undefined || at.bottom < top.bottom || at.top > box.bottom ? [] : [Math.round(box.right - at.right)]
        })
        return {
          names: [...new Set(columns)],
          many: columns.length > 3,
          headTop: Math.round(top.top - box.top),
          // The dates' own ground, at both ends of the screen and in the corner over the names.
          ground: [box.left + 6, box.left + box.width / 3, box.right - names / 2].every((x) => head.contains(under(x, top.top + top.height / 2))),
          painted: getComputedStyle(head).backgroundColor !== 'rgba(0, 0, 0, 0)' && top.left <= box.left + 1 && top.right >= box.right - 1,
        }
      }, he.board.days)
    const inPlace = { names: [0], many: true, headTop: 0, ground: true, painted: true }
    for (const size of Object.values(he.board.rowSizes)) {
      await page.getByRole('button', { name: he.board.options, exact: true }).tap()
      await page.getByText(size, { exact: true }).tap()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(await places()).toEqual(inPlace)
      for (const end of ['first', 'last'] as const) {
        // More days are read as an end comes near, so it is asked for until there are no more.
        let held = -1
        for (let turn = 0; turn < 8; turn += 1) {
          const width = await board(page).evaluate((element, to) => {
            element.scrollTo({ left: to === 'first' ? 0 : -element.scrollWidth, top: 120 })
            return element.scrollWidth
          }, end)
          await page.waitForTimeout(REST_MS)
          expect(await places(), `${size}, ${end}`).toEqual(inPlace)
          if (width === held) break
          held = width
        }
      }
      // Sideways and down in one move of a finger.
      const at = await middle(page)
      await drag(page, at, { x: at.x - 90, y: at.y - 90 }, { steps: 6 })
      await expectWholeDays(page)
      expect(await places()).toEqual(inPlace)
      await openTimeline(page)
    }
  })

  await test.step('a day present opens a new leave, a leave opens its own, a day that passed opens nothing', async () => {
    await pressDay(page, 'אורן ברק', /10 בנובמבר/)
    await page.waitForTimeout(REST_MS)
    await expectNothingPressed(page)
    await pressDay(page, 'אורן ברק', /12 בנובמבר/)
    await expect(form(page)).toBeVisible()
    await expect(drawer(page).getByRole('combobox', { name: he.leaves.soldier })).toHaveValue('אורן ברק')
    await closeWhatOpened(page)
    // The request that waits, on days its soldier is present.
    await pressDay(page, 'יואב דהן', /13 בנובמבר/)
    await expect(drawer(page).getByRole('button', { name: he.leaves.approve, exact: true })).toBeVisible()
    await closeWhatOpened(page)
  })

  await test.step('the rows pass under the head, the last one clears the bar, and nothing around the board moves', async () => {
    await page.setViewportSize({ width: 360, height: 640 })
    const { x, y } = await middle(page)
    const today = page.getByRole('button', { name: `${he.workspace.today} 11`, exact: true })
    const headBefore = await today.boundingBox()
    const barBefore = await barPlaces(page)
    for (let turn = 0; turn < 4; turn += 1) await drag(page, { x, y: y + 160 }, { x, y: y - 160 }, { steps: 6 })
    const at = await expectWholeDays(page)
    expect(at.top).toBeGreaterThan(0)
    expect(await today.boundingBox()).toEqual(headBefore)
    const head = await days(page).boundingBox()
    if (head === null) throw new Error('no dates')
    // The strip of dates is wider than the phone, so it is asked for at a place in sight.
    const over = await page.evaluate(([left, top]) => document.elementFromPoint(left, top)?.closest('[role=group]')?.getAttribute('aria-label'), [x, head.y + head.height / 2] as const)
    expect(over).toBe(he.board.days)
    // The bar folded where it stands to one circle, and the action circle went with it (D-530).
    await page.waitForTimeout(REST_MS)
    const folded = await barPlaces(page)
    expect(folded.middles).toEqual(barBefore.middles.slice(0, 1))
    expect(folded.height).toBe(barBefore.height)
    const last = await board(page).getByRole('listitem').last().boundingBox()
    if (last === null) throw new Error('no rows')
    expect(last.y + last.height).toBeLessThanOrEqual(folded.top)
    // It ends 16 above the bar as it stands, and the days run on under it to the end of the screen (D-527).
    expect(Math.round(barBefore.top - last.y - last.height)).toBe(16)
    const ends = await board(page).evaluate((element) => {
      const bottom = element.getBoundingClientRect().bottom
      return [...element.querySelectorAll('[data-day-column]')].map((column) => Math.round(bottom - column.getBoundingClientRect().bottom))
    })
    expect(new Set(ends)).toEqual(new Set([0]))
    // A press on the circle opens the bar, and leads nowhere; a scroll down folds it again, and a small one up opens it.
    const scrolled = () => board(page).evaluate((element) => element.scrollTop)
    const from = await scrolled()
    await navigation(page).getByRole('button').tap()
    await page.waitForTimeout(REST_MS)
    expect(await barPlaces(page)).toEqual(barBefore)
    expect(await scrolled()).toBe(from)
    await drag(page, { x, y: y - 100 }, { x, y: y + 160 }, { hold: 80 })
    await drag(page, { x, y: y + 160 }, { x, y: y - 160 }, { hold: 80 })
    await page.waitForTimeout(REST_MS)
    expect((await barPlaces(page)).middles).toHaveLength(1)
    await drag(page, { x, y: y - 60 }, { x, y: y + 60 }, { hold: 80 })
    await page.waitForTimeout(REST_MS)
    expect(await barPlaces(page)).toEqual(barBefore)
    await expectNothingPressed(page)
  })
})
