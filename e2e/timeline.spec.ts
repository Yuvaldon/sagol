import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { openSoldierCard } from './support/soldiers.ts'
import { createSoldier } from './support/soldiers.ts'
import { NOW, board, choose, closeDrawer, openRotation, typeDate } from './support/leaves.ts'
import { chooseOption, openOptions, optionsMenu } from './support/board.ts'
import { addUnit, enterAsOwner, expectNoAxeViolations, openBoardOnTimeline, openModule, ORGANIZATION, OWNER, waitForSettledScreen } from './support/workspace.ts'

// V3's demo: the board with real soldiers, a unit and a week in the URL, on desktop and mobile, RTL, with
// axe. Sample data, tests only.

const TOUCH_TARGET_PX = 44
const THIS_WEEK = '8 בנובמבר 2026'
const NEXT_WEEK = '15 בנובמבר 2026'

function boardRows(page: Page): Locator {
  return board(page).getByRole('list', { name: he.timeline.names }).getByRole('listitem')
}

function groupHeading(page: Page, label: string) {
  return board(page).getByRole('heading', { level: 2, name: new RegExp(`^${label} ${he.timeline.soldiersInGroup}`) })
}

/** The week in sight, by its first day's header (D-480). */
async function expectWeek(page: Page, first: string, other: string) {
  await expect(page.getByRole('button', { name: new RegExp(`(?<!\\d)${first}`) }).first()).toBeVisible()
  await expect(page.getByRole('button', { name: new RegExp(`(?<!\\d)${other}`) })).toHaveCount(0)
}

/** A company with two platoons. */
async function buildUnits(page: Page) {
  await openModule(page, he.units.open)
  await addUnit(page, 'פלוגה')
  for (const name of ['מחלקה א', 'מחלקה ב']) await addUnit(page, name, 'פלוגה')
  await closeDrawer(page)
}

async function createPlacedSoldier(page: Page, firstName: string, lastName: string, unit: string) {
  await createSoldier(page, firstName, lastName, async () => {
    await choose(page, he.soldiers.unit, unit)
    await typeDate(page, he.soldiers.placedFrom, '01', '01', '2026')
  })
}

/** Two soldiers in two platoons; the first moves to the second platoon today, Wednesday. */
async function buildRoster(page: Page) {
  await createPlacedSoldier(page, 'יעל', 'שחר', 'מחלקה א')
  await createPlacedSoldier(page, 'נועם', 'לב', 'מחלקה ב')
  await openSoldierCard(page, 'יעל שחר', { full: true })
  await page.getByRole('button', { name: he.soldiers.moveOpen }).click()
  await choose(page, he.soldiers.unit, 'מחלקה ב')
  await page.getByRole('button', { name: he.soldiers.moveSubmit, exact: true }).click()
  await expect(page.getByRole('list', { name: he.soldiers.historyLabel }).getByRole('listitem')).toHaveCount(2)
  await closeDrawer(page)
}

async function pickUnit(page: Page, name: string) {
  await chooseOption(page, he.board.unit, name)
}

// The steps read the timeline's bars, which a phone opens only when asked (D-290).
test.beforeEach(async ({ page, isMobile }) => {
  await openBoardOnTimeline(page, isMobile)
})

test('the board: rows by unit, a unit and a week in the URL, and the soldier behind a name', async ({ page }, testInfo) => {
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)

  await test.step('with no rotation, routine shows the board under a band; the root unit from the claim can hold one (D-257, D-223)', async () => {
    await expect(page.getByRole('heading', { name: he.workspace.routineTitle })).toBeVisible()
    await expect(page.getByRole('button', { name: he.workspace.openRotation })).toBeVisible()
    await expect(board(page)).toBeVisible()
    // Only the destination is in the address; a phone's load here also names the timeline it asked for (D-290).
    await expect(page).toHaveURL(/\/\?(view=timeline|tab=board)$/)
    await expectNoAxeViolations(page)
  })

  await test.step('units, soldiers and a rotation fill the board in this week, with no groups until they are asked for (D-540)', async () => {
    await buildUnits(page)
    await buildRoster(page)
    await openRotation(page, [OWNER.name], 'פלוגה')
    await page.goto('/?range=week')
    await expectWeek(page, THIS_WEEK, NEXT_WEEK)
    await expect(page.getByRole('button', { name: he.workspace.today, exact: true })).toHaveCount(0)
    await expect(boardRows(page)).toHaveCount(3)
    await expect(board(page).getByRole('heading', { level: 2 })).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('grouped by unit, a heading is the unit’s own name', async () => {
    await chooseOption(page, he.board.group, he.workspace.groupKeys.unit)
    // Today she is in מחלקה ב, so that is her group (D-105).
    // The owner serves in the root unit from the claim, so the root is the first group (D-223).
    await expect(groupHeading(page, ORGANIZATION)).toBeVisible()
    await expect(boardRows(page).nth(1)).toContainText(OWNER.name)
    await expect(groupHeading(page, 'מחלקה ב')).toBeVisible()
    await expect(boardRows(page).nth(3)).toContainText('נועם לב')
    await expect(boardRows(page).nth(4)).toContainText('יעל שחר')
    await expect(groupHeading(page, he.soldiers.noUnit)).toHaveCount(0)
    await expectNoAxeViolations(page)
    await chooseOption(page, he.board.group, he.workspace.groupKeys.none)
    await expect(board(page).getByRole('heading', { level: 2 })).toHaveCount(0)
  })

  await test.step('a unit narrows the board to who served in it this week, and mutes the other days', async () => {
    await pickUnit(page, 'מחלקה א')
    await expect(page).toHaveURL(/filter=/)
    await expect(boardRows(page)).toHaveCount(1)
    await expect(boardRows(page).nth(0)).toContainText('יעל שחר')
    await expect(boardRows(page).nth(0)).toContainText(`${he.timeline.outOfScope}: 11–14 בנוב׳`)
    await expectNoAxeViolations(page)
  })

  // The week moves in place of the current history entry, so the back button never replays it (D-332).
  await test.step('the week moves, and "today" comes back to this week', async () => {
    await page.getByRole('button', { name: he.workspace.nextWindow.week }).click()
    // The selected day moves a week, and the window with it (D-480).
    await expect(page).toHaveURL(/day=2026-11-18/)
    await expect(board(page)).toHaveCount(0)
    await expect(page.getByRole('heading', { name: he.timeline.emptyScopeTitle })).toBeVisible()
    await expectNoAxeViolations(page)

    await page.getByRole('button', { name: he.workspace.today, exact: true }).click()
    await expectWeek(page, THIS_WEEK, NEXT_WEEK)
    await expect(boardRows(page)).toHaveCount(1)
    await expect(page).not.toHaveURL(/day=/)
    await expect(page).toHaveURL(/filter=/)
  })

  await test.step('a link reopens the same unit and week', async () => {
    await pickUnit(page, ORGANIZATION)
    await page.getByRole('button', { name: he.workspace.nextWindow.week }).click()
    await pickUnit(page, 'פלוגה')
    await page.reload()
    await expectWeek(page, NEXT_WEEK, THIS_WEEK)
    await openOptions(page)
    await expect(optionsMenu(page).getByRole('button', { name: `${he.board.unit} · פלוגה` })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(boardRows(page)).toHaveCount(2)
  })

  await test.step('a name opens the soldier, and closing keeps the board as it was', async () => {
    await board(page).getByRole('button', { name: /נועם לב/ }).click()
    await expect(page.getByRole('heading', { name: 'נועם לב', exact: true })).toBeVisible()
    // A phone's drawer and its scrim lie over the bars, not under them, once the drawer has entered. The modal makes the
    // bars inert, and hit testing skips what is inert, so the test lifts it for the moment of the check. A wide screen's
    // side panel stands beside the rail and leaves the board in reach (D-491).
    await waitForSettledScreen(page)
    const covered = await page.evaluate(() => {
      const inert = [...document.querySelectorAll('[inert]')]
      for (const element of inert) element.removeAttribute('inert')
      const bars = [...document.querySelectorAll('nav')].filter((bar) => bar.closest('[role="dialog"]') === null)
      const answer = bars.every((bar) => {
        const box = bar.getBoundingClientRect()
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return top !== null && !bar.contains(top)
      })
      for (const element of inert) element.setAttribute('inert', '')
      return answer
    })
    expect(covered).toBe(testInfo.project.name !== 'desktop')
    await expect(page).toHaveURL(/panel=soldiers/)
    await expect(page).toHaveURL(/day=2026-11-18/)
    await closeDrawer(page)
    await expect(page).not.toHaveURL(/panel=/)
    await expect(page).toHaveURL(/filter=/)
    await expectWeek(page, NEXT_WEEK, THIS_WEEK)
  })

  await test.step('on a phone a month scrolls sideways and the names stay; on a desktop the week fits', async () => {
    // A phone's week fits its width; a month is wider (D-480).
    if (testInfo.project.name === 'mobile') await chooseOption(page, he.board.range, he.workspace.ranges.month)
    const scroller = board(page)
    const sizes = await scroller.evaluate((element) => ({ scroll: element.scrollWidth, client: element.clientWidth }))
    const name = board(page).getByRole('button', { name: /נועם לב/ })
    if (testInfo.project.name === 'mobile') {
      expect(sizes.scroll).toBeGreaterThan(sizes.client)
      const before = await name.boundingBox()
      await scroller.evaluate((element) => {
        element.scrollBy({ left: -200 })
      })
      const after = await name.boundingBox()
      if (before === null || after === null) throw new Error('no name')
      expect(Math.abs(after.x - before.x)).toBeLessThan(1)
      expect(after.height).toBeGreaterThanOrEqual(TOUCH_TARGET_PX)
    } else {
      expect(sizes.scroll).toBeLessThanOrEqual(sizes.client)
    }
    await expectNoAxeViolations(page)
  })
})

test('the drawer and its scrim do not move for who asks for less motion, only fade (OI-058, D-500)', async ({ page }) => {
  // A wide screen's side panel has no scrim (D-491): what moves there is the panel alone.
  const animationsOf = (target: Page) =>
    target.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]')
      const overlay = dialog?.closest('.enter-scrim') ?? null
      const surface = dialog?.closest('.enter-surface')
      if (!(surface instanceof HTMLElement)) throw new Error('no drawer')
      const scrim = overlay instanceof HTMLElement ? getComputedStyle(overlay).animationName : 'none'
      return [scrim, getComputedStyle(surface).animationName]
    })

  await enterAsOwner(page)
  await openModule(page, he.units.open)
  expect(await animationsOf(page)).not.toEqual(['none', 'none'])
  await closeDrawer(page)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openModule(page, he.units.open)
  // A short crossfade only (D-500): opacity, never the slide of `sheet-in` or `drawer-in`.
  const [scrim, surface] = await animationsOf(page)
  expect(['none', 'scrim-in']).toContain(scrim)
  expect(surface).toBe('scrim-in')
  await expectNoAxeViolations(page)
})
