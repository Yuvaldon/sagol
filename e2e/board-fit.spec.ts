import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NOW, closeDrawer, createType, openRotationInNewUnit, requestLeave } from './support/leaves.ts'
import { createSoldier } from './support/soldiers.ts'
import { OWNER, enterAsOwner, navigation, openTab, waitForSettledScreen } from './support/workspace.ts'

// The board fits a phone (D-497): a month cell keeps its names and its "+N" inside itself at every height, the page
// itself never scrolls, so the head's buttons and the tab bar stay where they are, the end of the movements scrolls
// clear of the tab bar, and a pending row's name lines up with a plain row's. Seen on a real phone of 412×915 with the
// browser's bars taking some of the height, so a shorter screen is checked too. RTL. Sample data, tests only.

const PHONE = { width: 412, height: 915 }
/** The same phone with the browser's bars and the staging band taking their part of the height. */
const SHORT_PHONE = { width: 412, height: 760 }
const PEOPLE = [
  ['עמית', 'כהן'],
  ['תומר', 'לוי'],
  ['זיו', 'ברגר'],
  ['פז', 'אדרי'],
] as const
const MORE = new RegExp(`^\\${he.board.morePrefix}\\d+$`)

/** The page never scrolls: the board scrolls inside the shell, and nothing hangs below or beside the screen. */
async function expectPageStill(page: Page) {
  const page_ = await page.evaluate(() => {
    const root = document.documentElement
    return { down: root.scrollHeight - root.clientHeight, across: root.scrollWidth - root.clientWidth, top: root.scrollTop }
  })
  expect(page_).toEqual({ down: 0, across: 0, top: 0 })
}

/**
 * Every button that floats over the screen (outside a dialog, and not in a list that scrolls, which clips its own) sits
 * wholly inside it: the head's, the tab bar's, a corner's.
 */
async function expectButtonsInside(page: Page) {
  const outside = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('button, [role=button]')]
      .filter((button) => button.closest('[role=dialog]') === null && button.getClientRects().length > 0)
      .filter((button) => {
        for (let box = button.parentElement; box !== null; box = box.parentElement) {
          if (['auto', 'scroll'].includes(getComputedStyle(box).overflowY)) return false
        }
        return true
      })
      .map((button) => ({ name: button.getAttribute('aria-label') ?? button.textContent ?? '', box: button.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 1 && (box.left < 0 || box.right > window.innerWidth || box.top < 0 || box.bottom > window.innerHeight))
      .filter(({ box }) => box.bottom > 0 && box.top < window.innerHeight)
      .map(({ name, box }) => `${name}: ${Math.round(box.left)}..${Math.round(box.right)} × ${Math.round(box.top)}..${Math.round(box.bottom)}`),
  )
  expect(outside).toEqual([])
}

/** Each "+N" lies inside its own cell, and no cell's names reach past its bottom. */
async function expectCellsHoldTheirLines(page: Page) {
  const calendar = page.getByRole('region', { name: he.engines.calendarLabel })
  const spilled = await calendar.evaluate((region, more) => {
    const pattern = new RegExp(more)
    return [...region.querySelectorAll<HTMLElement>('[aria-pressed]')].flatMap((cell) => {
      const box = cell.getBoundingClientRect()
      return [...cell.querySelectorAll<HTMLElement>('[aria-hidden] > span')]
        .filter((line) => line.getBoundingClientRect().bottom > box.bottom + 0.5 || line.getBoundingClientRect().top < box.top - 0.5)
        .map((line) => `${cell.textContent?.slice(0, 20) ?? ''}: ${line.textContent ?? ''}${pattern.test(line.textContent ?? '') ? ' (+N)' : ''}`)
    })
  }, MORE.source)
  expect(spilled).toEqual([])
}

test('a phone: the calendar cells hold their names, and the page never scrolls under the board', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'the phone board')
  await page.setViewportSize(PHONE)
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  const calendar = page.getByRole('region', { name: he.engines.calendarLabel })

  await test.step('five people away on the same days', async () => {
    for (const [first, last] of PEOPLE) await createSoldier(page, first, last)
    await openRotationInNewUnit(page, [OWNER.name, ...PEOPLE.map(([first, last]) => `${first} ${last}`)])
    await page.goto('/?panel=leave_types')
    await createType(page, { name: 'רגילה', color: he.palette.teal })
    await closeDrawer(page)
    await requestLeave(page, { type: 'רגילה', from: ['10', '11', '2026'], to: ['13', '11', '2026'], approveNow: true })
    for (const [index, [first, last]] of PEOPLE.entries()) {
      await requestLeave(page, {
        type: 'רגילה',
        from: [String(11 + index), '11', '2026'],
        to: [String(15 + index), '11', '2026'],
        approveNow: index % 2 === 1,
        soldier: [first, `${first} ${last}`],
      })
    }
  })

  for (const viewport of [PHONE, SHORT_PHONE]) {
    await test.step(`the month at ${viewport.width}×${viewport.height}: every cell holds its names and its "+N"`, async () => {
      await page.setViewportSize(viewport)
      await page.goto('/?view=calendar')
      await expect(calendar).toBeVisible()
      // 13 November has all five away: the last line it has counts the rest.
      const busy = calendar.getByRole('button', { name: /13 בנובמבר 2026/ })
      await expect(busy.getByText(MORE)).toBeVisible()
      await waitForSettledScreen(page)
      await expectCellsHoldTheirLines(page)
      await expectPageStill(page)
      await expectButtonsInside(page)
    })
  }

  await test.step('the movements: the page stays, the head keeps its buttons, and the end clears the tab bar', async () => {
    await page.setViewportSize(PHONE)
    await page.goto('/?view=list')
    const list = page.getByRole('region', { name: he.board.movements })
    await expect(list).toBeVisible()
    await waitForSettledScreen(page)
    await expectPageStill(page)
    const options = page.getByRole('button', { name: new RegExp(`^${he.board.options}`) })
    await expect(options).toBeInViewport()
    await list.evaluate((element) => {
      element.scrollTop = element.scrollHeight
    })
    await waitForSettledScreen(page)
    await expectPageStill(page)
    await expect(options).toBeInViewport()
    await expectButtonsInside(page)
    const end = await list.evaluate((element) => element.querySelector('ol')?.lastElementChild?.getBoundingClientRect().bottom ?? 0)
    const bar = await navigation(page).boundingBox()
    if (bar === null) throw new Error('no tab bar')
    expect(end).toBeLessThanOrEqual(bar.y)
  })

  await test.step('a pending row and a plain row start their names at the same inset', async () => {
    await page.getByRole('region', { name: he.board.movements }).evaluate((element) => {
      element.scrollTop = 0
    })
    const starts = await page.getByRole('region', { name: he.board.movements }).evaluate((element) =>
      [...element.querySelectorAll<HTMLElement>('section > ul > li button')].map((row) => {
        const name = row.querySelector<HTMLElement>('.font-semibold')
        return name === null ? null : Math.round(name.getBoundingClientRect().right)
      }),
    )
    const found = [...new Set(starts.filter((start): start is number => start !== null))]
    expect(found.length).toBeGreaterThan(0)
    expect(Math.max(...found) - Math.min(...found)).toBeLessThanOrEqual(1)
  })

  await test.step('the drawer of a day and the pages of the other tabs hold what they scroll as well', async () => {
    await page.goto('/?view=calendar&day=2026-11-13')
    await calendar.getByRole('button', { name: /13 בנובמבר 2026/ }).click()
    await expect(calendar.getByRole('button', { name: /13 בנובמבר 2026/ })).toHaveAttribute('aria-expanded', 'true')
    await waitForSettledScreen(page)
    await expectPageStill(page)
    for (const name of ['today', 'me'] as const) {
      await openTab(page, name)
      await waitForSettledScreen(page)
      await expectPageStill(page)
      await expectButtonsInside(page)
    }
  })
})
