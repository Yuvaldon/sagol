import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { drag, fingers } from './support/touch.ts'
import { capsule, expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'

// The board of the pilot's two screens on a phone, as its commander uses it. Sample data, tests only.

const SETUP_MS = 120_000

const back = (page: Page) => page.getByRole('button', { name: `${he.workspace.today} 11`, exact: true })
const options = (page: Page) => page.getByRole('button', { name: new RegExp(`^${he.board.options}`) })
const month = (page: Page) => page.getByRole('button', { name: new RegExp(`${he.board.jump}$`) })

async function show(page: Page, view: string) {
  await options(page).tap()
  // The input of a choice is out of sight, and its words are what a finger finds.
  await page.getByRole('radiogroup', { name: he.workspace.view, exact: true }).locator('label').filter({ hasText: view }).tap()
  await waitForSettledScreen(page)
}

async function left(page: Page, name: 'options' | 'month') {
  const box = await (name === 'options' ? options(page) : month(page)).boundingBox()
  if (box === null) throw new Error(`no ${name}`)
  return Math.round(box.x)
}

test.use({ actionTimeout: 8_000 })

test('the board of a commander, in every view', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)
  await page.goto('/')
  await waitForSettledScreen(page)

  await test.step('the options stand before the month in every view, and the way back to today is there only once today is not (D-552)', async () => {
    const at = await left(page, 'options')
    for (const view of [he.workspace.views.timeline, he.workspace.views.list, he.workspace.views.calendar]) {
      await show(page, view)
      expect(await left(page, 'options')).toBe(at)
      expect(await left(page, 'month')).toBeLessThan(at)
      await expect(back(page)).toHaveCount(0)
    }
    await expectNoAxeViolations(page)
  })

  await test.step('in another month it comes, and nothing beside it moves; it goes with the press, and the keyboard with it', async () => {
    const who = page.getByRole('radiogroup', { name: he.screens.who })
    const profile = page.getByRole('button', { name: he.screens.profile, exact: true })
    const places = async () => Promise.all([who, profile].map((part) => part.boundingBox()))
    const before = await places()
    await month(page).tap()
    await page.getByRole('region', { name: he.board.jump }).getByRole('button', { name: /אוקטובר 2026/ }).tap()
    await expect(back(page)).toBeVisible()
    await waitForSettledScreen(page)
    expect(await places()).toEqual(before)
    await expectNoAxeViolations(page)
    await back(page).focus()
    await page.keyboard.press('Enter')
    await expect(back(page)).toHaveCount(0)
    await expect(options(page)).toBeFocused()
  })

  await test.step('the month follows a finger sideways, with the next one beside it, and lands on one of them (D-556)', async () => {
    const day = (date: string) => page.getByRole('main').locator(`[data-day="${date}"]`)
    const at = await day('2026-11-18').first().boundingBox()
    if (at === null) throw new Error('no day')
    const y = at.y + at.height / 2
    const title = (name: RegExp) => expect(page.getByRole('heading', { level: 2, name })).toBeAttached()
    await title(/^נובמבר/)

    // A little and slowly: it goes back, and nothing was chosen on the way.
    await drag(page, { x: 200, y }, { x: 260, y }, { hold: 200 })
    await waitForSettledScreen(page)
    await title(/^נובמבר/)
    await expect(page.locator('[data-month-beside]')).toHaveCount(0)
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(0)

    // Halfway, the month that comes next stands beside this one, already written.
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number) => session.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y }] })
    await touch('touchStart', 60)
    for (const x of [90, 140, 200, 260]) await touch('touchMove', x)
    const coming = page.locator('[data-month-beside="1"]')
    await expect(coming.locator('[data-day="2026-12-09"]')).toBeInViewport()
    await page.waitForTimeout(200)
    await touch('touchEnd')
    await session.detach()
    await title(/^דצמבר/)
    await waitForSettledScreen(page)
    await expect(back(page)).toBeVisible()

    // Two quick ones, the second while the first still lands: two months back.
    for (let turn = 0; turn < 2; turn += 1) await fingers(page, [300, 250, 190, 130].map((x) => [{ x, y }]))
    await title(/^אוקטובר/)
    await waitForSettledScreen(page)
    await back(page).tap()
    await title(/^נובמבר/)
  })

  await test.step('a day that is held begins a range, and the next one pressed ends it; until then nothing is written (D-560)', async () => {
    const day = (date: string) => page.getByRole('main').locator(`[data-day="${date}"]`)
    const hold = async (date: string) => {
      const at = await day(date).boundingBox()
      if (at === null) throw new Error('no day')
      await fingers(page, [[{ x: at.x + at.width / 2, y: at.y + at.height / 2 }]], { hold: 700 })
    }
    await hold('2026-11-17')
    await expect(day('2026-11-17').locator('[data-waits]')).toHaveCount(1)
    await expect(capsule(page)).toContainText('17 בנוב')
    await expectNoAxeViolations(page)
    await day('2026-11-19').tap()
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(3)
    await expect(capsule(page)).toContainText(`17 ${he.request.until} 19 בנוב`)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // The form takes both days.
    await capsule(page).tap()
    const form = page.getByRole('dialog', { name: he.leaves.new })
    await expect(form.getByRole('button', { name: new RegExp(`^${he.request.firstDay}`) })).toContainText('17')
    await expect(form.getByRole('button', { name: new RegExp(`^${he.request.lastDay}`) })).toContainText('19')
    await page.keyboard.press('Escape')
    await expect(form).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(page.locator('[data-day][aria-pressed="true"]')).toHaveCount(1)
    // The way back to the start lets go of it too.
    await hold('2026-11-17')
    await expect(page.locator('[data-waits]')).toHaveCount(1)
    await page.getByRole('navigation', { name: he.workspace.navigation }).getByRole('button', { name: he.workspace.board, exact: true }).tap()
    await expect(page.locator('[data-waits]')).toHaveCount(0)
  })

  await test.step('the options are ready made choices, and what is chosen stands under the head until it is pressed (D-558)', async () => {
    await page.goto('/')
    const requests = page.getByRole('main').locator('[data-event]')
    await expect(requests.first()).toBeVisible()
    const all = await requests.count()
    const row = (name: string) => page.getByRole('dialog', { name: he.board.options }).getByRole('button', { name: new RegExp(`^${name}`) })
    await options(page).tap()
    await expect(row(he.board.filter)).toHaveCount(0)
    await expect(row(he.board.sort)).toHaveCount(0)
    await row(he.board.presence).tap()
    await expectNoAxeViolations(page)
    await page.getByRole('dialog', { name: he.board.options }).locator('label').filter({ hasText: he.board.awayToday }).tap()
    await page.keyboard.press('Escape')
    const chosen = page.getByRole('group', { name: he.kit.chosen })
    await expect(chosen.getByRole('button')).toHaveText(['', he.board.awayToday])
    await expect.poll(() => requests.count()).toBeLessThan(all)
    await expectNoAxeViolations(page)
    await show(page, he.workspace.views.timeline)
    await expect(chosen.getByRole('button')).toHaveText(['', he.board.awayToday])
    const pick = async (name: string, choice: string) => {
      await options(page).tap()
      await row(name).tap()
      await page.getByRole('dialog', { name: he.board.options }).locator('label').filter({ hasText: choice }).tap()
      await page.keyboard.press('Escape')
    }
    await pick(he.board.sort, he.workspace.sortKeys.rank)
    await pick(he.board.group, he.workspace.groupKeys.rank)
    await expect(chosen.getByRole('button')).toHaveText(['', he.board.awayToday, `${he.board.sort} · ${he.workspace.sortKeys.rank}`, `${he.board.group} · ${he.workspace.groupKeys.rank}`])
    // What takes everything out keeps its place while the others go on past the edge (D-577).
    const clear = chosen.getByRole('button', { name: he.kit.chosenClear })
    const at = await clear.boundingBox()
    await chosen.getByRole('button').last().scrollIntoViewIfNeeded()
    expect(await clear.boundingBox()).toEqual(at)
    await expectNoAxeViolations(page)
    await chosen.getByRole('button', { name: new RegExp(he.board.awayToday) }).tap()
    await expect(chosen.getByRole('button')).toHaveCount(3)
    await clear.tap()
    await expect(chosen).toHaveCount(0)
    await expect(page).toHaveURL(/view=timeline/)
  })

  await test.step('the month of the movements opens the small one, a day there comes to the top, and a request follows it (D-559)', async () => {
    await show(page, he.workspace.views.list)
    await month(page).tap()
await page.getByRole('dialog', { name: he.board.jump }).getByRole('gridcell', { name: /20 בנובמבר/ }).tap()
    await expect(page.getByRole('dialog', { name: he.board.jump })).toHaveCount(0)
    await expect(capsule(page)).toContainText('20 בנוב')
    await expectNoAxeViolations(page)
  })

  await test.step('on the timeline a second press on a date opens its day under the rows, and a pull down closes it (D-564)', async () => {
    await page.goto('/')
    await show(page, he.workspace.views.timeline)
    const date = (name: RegExp) => page.getByRole('group', { name: he.board.days }).getByRole('button', { name })
    const day = page.getByRole('region', { name: he.board.dayPanel })
    await date(/15 בנובמבר/).tap()
    await expect(day).toHaveCount(0)
    await date(/15 בנובמבר/).tap()
    await expect(day.getByRole('heading', { level: 3 })).toContainText('15')
    await waitForSettledScreen(page)
    await expect(day.getByRole('radio', { name: he.screens.report })).toBeVisible()
    // The report takes the screen up to the dates, and the events give it back (D-570).
    const edge = async () => Math.round((await day.boundingBox())?.y ?? 0)
    const half = await edge()
    await day.getByRole('radio', { name: he.screens.report }).tap()
    await waitForSettledScreen(page)
    expect(await edge()).toBeLessThan(half - 100)
    await expect(date(/15 בנובמבר/)).toBeInViewport()
    await expectNoAxeViolations(page)
    await day.getByRole('radio', { name: he.screens.events }).tap()
    await waitForSettledScreen(page)
    expect(await edge()).toBe(half)
    await expectNoAxeViolations(page)
    // Another date takes its place, and the last of the rows can still be read above it.
    await date(/17 בנובמבר/).tap()
    await expect(day.getByRole('heading', { level: 3 })).toContainText('17')
    const board = page.getByRole('region', { name: he.timeline.label })
    await board.evaluate((element) => { element.scrollTo({ top: element.scrollHeight }) })
    const [last, top] = [await board.getByRole('listitem').last().boundingBox(), await day.boundingBox()]
    expect((last?.y ?? 0) + (last?.height ?? 0)).toBeLessThanOrEqual(top?.y ?? 0)
    const at = { x: (top?.x ?? 0) + (top?.width ?? 0) / 2, y: (top?.y ?? 0) + 20 }
    await drag(page, at, { x: at.x, y: at.y + 260 }, { steps: 6 })
    await expect(day).toHaveCount(0)
    await expect(page.getByRole('group', { name: he.board.days }).getByRole('button', { pressed: true })).toHaveCount(0)
    // A tap right after the list moved, as it does when the day gives its room back, is the end of a scroll.
    await waitForSettledScreen(page)
    await page.waitForTimeout(900)
    await date(/17 בנובמבר/).tap()
    await date(/17 בנובמבר/).tap()
    await expect(day).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(day).toHaveCount(0)
  })

  await test.step('an event that has room opens in half a screen, one that would be cut raises the day and comes back, and so does the report (D-569, D-570)', async () => {
    const day = page.getByRole('region', { name: he.board.dayPanel })
    const top = async () => {
      await waitForSettledScreen(page)
      return Math.round((await day.boundingBox())?.y ?? 0)
    }
    /** Where the day came to, once two looks a while apart agree: it is moved by the page, which no animation tells of. */
    const rested = async () => {
      let at = await top()
      for (;;) {
        await page.waitForTimeout(200)
        const now = await top()
        if (now === at) return now
        at = now
      }
    }
    const upright = page.viewportSize()
    if (upright === null) throw new Error('no screen')
    await page.setViewportSize({ width: 412, height: 839 })
    await page.goto('/?tab=board&view=calendar&day=2026-11-18')
    const rows = day.locator('[data-request]')
    await expect(rows).toHaveCount(1)
    const half = await rested()
    // One event: all of it is in sight where the day stands, so nothing moves, when it opens and when it closes.
    await rows.first().tap()
    await expect(day.locator('[data-unfold]').getByRole('button').first()).toBeInViewport({ ratio: 1 })
    expect(await rested()).toBe(half)
    await rows.first().tap()
    expect(await rested()).toBe(half)

    // The report, and back to where the day was; raised by hand before it, it stays.
    await day.getByRole('radio', { name: he.screens.report }).tap()
    await expect.poll(top).toBeLessThan(half - 100)
    const whole = await rested()
    await expectNoAxeViolations(page)
    await day.getByRole('radio', { name: he.screens.events }).tap()
    await expect.poll(top).toBe(half)
    await day.getByRole('heading', { level: 3 }).getByRole('button').tap()
    await expect.poll(top).toBe(whole)
    await day.getByRole('radio', { name: he.screens.report }).tap()
    await day.getByRole('radio', { name: he.screens.events }).tap()
    expect(await rested()).toBe(whole)

    // On a low screen the same event has no room, so it raises the day, and closing it goes back.
    await page.setViewportSize({ width: 360, height: 560 })
    await page.goto('/?tab=board&view=calendar&day=2026-11-18')
    await expect(rows).toHaveCount(1)
    const low = await rested()
    await rows.first().tap()
    await expect.poll(top).toBeLessThan(low)
    await expect(day.locator('[data-unfold]').getByRole('button').first()).toBeInViewport({ ratio: 1 })
    await rows.first().tap()
    await expect.poll(top).toBe(low)

    // Three events, and the last of them still has room: where it stands decides, and not how many there are.
    await page.setViewportSize({ width: 412, height: 839 })
    await page.goto('/?tab=board&view=calendar&day=2026-11-12')
    await expect.poll(() => rows.count()).toBeGreaterThan(2)
    const several = await rested()
    await rows.last().tap()
    await expect(day.locator('[data-unfold]').getByRole('button').last()).toBeInViewport({ ratio: 1 })
    expect(await rested()).toBe(several)
    await page.setViewportSize(upright)
  })

  await test.step('the board tab, held, opens the views over the finger: slide and lift, or lift and press, from the people too (D-566)', async () => {
    await page.goto('/')
    await waitForSettledScreen(page)
    const bar = page.getByRole('navigation', { name: he.workspace.navigation })
    const tab = bar.getByRole('button', { name: he.workspace.board, exact: true })
    const views = bar.getByRole('group', { name: he.workspace.view })
    const box = await tab.boundingBox()
    if (box === null) throw new Error('no tab')
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = at.y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: at.x, y }] })
    const middle = async (view: string) => {
      const row = await views.getByRole('button', { name: view }).boundingBox()
      if (row === null) throw new Error(`no ${view}`)
      return row.y + row.height / 2
    }
    await touch('touchStart')
    await expect(views.getByRole('button')).toHaveText([he.workspace.views.calendar, he.workspace.views.timeline, he.workspace.views.list])
    // From the thumb up, and each in its place whichever is in sight.
    const places = [await middle(he.workspace.views.calendar), await middle(he.workspace.views.timeline), await middle(he.workspace.views.list)]
    expect(places.toSorted((a, b) => b - a)).toEqual(places)
    await touch('touchMove', at.y - 30)
    await touch('touchMove', (places[1] ?? 0) + 32)
    await expect(views.locator('[data-pointed]')).toHaveCount(1)
    await touch('touchEnd')
    await expect(views).toHaveCount(0)
    await expect(page.getByRole('region', { name: he.timeline.label })).toBeVisible()

    // Lifted where it was held, they stay for a press; a press elsewhere closes them and does nothing else.
    await touch('touchStart')
    await expect(views.getByRole('button').first()).toBeVisible()
    await touch('touchEnd')
    await expect(views.getByRole('button', { name: he.workspace.views.timeline })).toHaveAttribute('aria-pressed', 'true')
    await waitForSettledScreen(page)
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(views).toHaveCount(0)

    // Lifted to the side: nothing.
    await touch('touchStart')
    await expect(views.getByRole('button').first()).toBeVisible()
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 20, y: 300 }] })
    await touch('touchEnd')
    await expect(views).toHaveCount(0)
    await expect(page.getByRole('region', { name: he.timeline.label })).toBeVisible()

    await bar.getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap()
    await waitForSettledScreen(page)
    await touch('touchStart')
    await expect(views.getByRole('button').first()).toBeVisible()
    await touch('touchEnd')
    await views.getByRole('button', { name: he.workspace.views.calendar }).tap()
    await expect(page.getByRole('main').locator('[data-day="2026-11-11"]').first()).toBeVisible()

    // A press on the tab itself closes them too, and moves nothing; the next one goes back to today.
    await page.goto('/?tab=board&view=calendar&day=2026-12-24')
    await expect(back(page)).toBeVisible()
    await waitForSettledScreen(page)
    await touch('touchStart')
    await expect(views.getByRole('button').first()).toBeVisible()
    await touch('touchEnd')
    await tab.tap()
    await expect(views).toHaveCount(0)
    await expect(back(page)).toBeVisible()
    await tab.tap()
    await expect(back(page)).toHaveCount(0)
    await session.detach()
  })

  await test.step("the people's tab, held, opens its two lists in the same way (D-597)", async () => {
    await page.goto('/')
    await waitForSettledScreen(page)
    const bar = page.getByRole('navigation', { name: he.workspace.navigation })
    const tab = bar.getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).first()
    const lists = bar.getByRole('group', { name: he.screens.lists })
    const box = await tab.boundingBox()
    if (box === null) throw new Error('no tab')
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', y = at.y) => session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: at.x, y }] })
    await touch('touchStart')
    await expect(lists.getByRole('button')).toHaveText([he.screens.people, he.screens.requests])
    const row = await lists.getByRole('button', { name: he.screens.requests }).boundingBox()
    if (row === null) throw new Error('no list')
    await touch('touchMove', at.y - 30)
    await touch('touchMove', row.y + row.height / 2 + 32)
    await expect(lists.locator('[data-pointed]')).toHaveCount(1)
    await touch('touchEnd')
    await expect(lists).toHaveCount(0)
    await expect(page.getByRole('main').getByRole('tab', { name: new RegExp(`^${he.screens.requests}`) })).toHaveAttribute('aria-selected', 'true')
    // Lifted where it was held, they wait for a press, and say which one is in sight.
    await waitForSettledScreen(page)
    await touch('touchStart')
    await expect(lists.getByRole('button').first()).toBeVisible()
    await touch('touchEnd')
    await expect(lists.getByRole('button', { name: he.screens.requests })).toHaveAttribute('aria-pressed', 'true')
    await expectNoAxeViolations(page)
    await lists.getByRole('button', { name: he.screens.people }).tap()
    await expect(page.getByRole('main').getByRole('tab', { name: he.screens.people })).toHaveAttribute('aria-selected', 'true')
    await session.detach()
  })

  await test.step('on its side the board is the whole screen, with one circle, and the day stands beside it (D-565)', async () => {
    const upright = page.viewportSize()
    if (upright === null) throw new Error('no screen')
    await page.goto('/?tab=board&view=timeline')
    await page.setViewportSize({ width: 839, height: 412 })
    await waitForSettledScreen(page)
    const bar = page.getByRole('navigation')
    await expect(page.getByRole('button', { name: he.screens.profile, exact: true })).toHaveCount(0)
    await expect(bar.getByRole('button')).toHaveCount(1)
    const board = page.getByRole('region', { name: he.timeline.label })
    await expect(board.getByRole('button', { name: new RegExp(`^נובמבר, ${he.workspace.ranges.two_weeks}`) })).toBeVisible()
    await expectNoAxeViolations(page)
    const whole = await board.boundingBox()
    expect([Math.round(whole?.y ?? -1), Math.round(whole?.height ?? 0)]).toEqual([0, 412])
    await bar.getByRole('button', { name: he.screens.openBar }).tap()
    await expect(bar.getByRole('button', { name: he.screens.people })).toBeVisible()
    await expectNoAxeViolations(page)
    // The options open over the board, and the bar stays open under them.
    await options(page).tap()
    await expect(page.getByRole('dialog', { name: he.board.options })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: he.board.options })).toHaveCount(0)
    await bar.getByRole('button', { name: new RegExp(`^${he.screens.addOn}`) }).tap()
    const form = page.getByRole('dialog', { name: he.leaves.new })
    await expect(form).toBeVisible()
    // Turned while it is written, the form keeps its words.
    await form.getByRole('textbox').fill('חתונה')
    await page.setViewportSize(upright)
    await waitForSettledScreen(page)
    await expect(form.getByRole('textbox')).toHaveValue('חתונה')
    await page.setViewportSize({ width: 839, height: 412 })
    await waitForSettledScreen(page)
    await expect(form.getByRole('textbox')).toHaveValue('חתונה')
    await page.keyboard.press('Escape')
    await expect(form).toHaveCount(0)
    // The board it was opened from is a new one, with its circle folded.
    await page.touchscreen.tap(200, 200)
    await expect(bar.getByRole('button')).toHaveCount(1)

    const date = page.getByRole('group', { name: he.board.days }).getByRole('button', { name: /17 בנובמבר/ })
    await page.goto('/?tab=board&view=timeline')
    await date.tap()
    await date.tap()
    const day = page.getByRole('region', { name: he.board.dayPanel })
    const [rows, beside] = [await board.boundingBox(), await day.boundingBox()]
    // One after the other, with at most the hairline between them.
    expect(Math.abs((rows?.x ?? 0) - (beside?.x ?? 0) - (beside?.width ?? 0))).toBeLessThanOrEqual(1)
    await expectNoAxeViolations(page)

    await page.goto('/?tab=board&view=calendar')
    await expect(day.getByRole('heading', { level: 3 })).toContainText('11')
    await page.getByRole('main').locator('[data-day="2026-11-18"]').first().tap()
    await expect(day.getByRole('heading', { level: 3 })).toContainText('18')
    await expectNoAxeViolations(page)
    await page.setViewportSize(upright)
    await waitForSettledScreen(page)
    await expect(page.getByRole('button', { name: he.screens.profile, exact: true })).toBeVisible()
  })
})
