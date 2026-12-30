import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { TYPE, YAEL_NAME, enterAsYael, setUpFighter, signOut } from './support/fighter.ts'
import { choose, drawer, openNewLeave, typeDate } from './support/leaves.ts'
import { expectNoAxeViolations, managePage, myRequestRow, navigation, openMyLeaves, openTab, tab } from './support/workspace.ts'

// The administrator's testing tools, on a phone (D-507): the floating button, where it is dragged, and looking at the
// app as another soldier, who here never signed in. Sample data, tests only.

const tools = (page: Page) => page.getByRole('button', { name: he.testingTools.open, exact: true })
const viewing = (page: Page) => page.getByRole('button', { name: `${he.testingTools.viewing} ${YAEL_NAME}`, exact: true })
const menu = (page: Page) => page.getByRole('dialog', { name: he.testingTools.open })

async function boxOf(locator: ReturnType<typeof tools>) {
  const box = await locator.boundingBox()
  if (box === null) throw new Error('not on the screen')
  return box
}

async function dragTo(page: Page, from: ReturnType<typeof tools>, x: number, y: number) {
  const box = await boxOf(from)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(x, y, { steps: 8 })
  await page.mouse.up()
}

test('the administrator looks at the app as a soldier, acts as them, and returns', async ({ page }) => {
  await setUpFighter(page)
  await page.goto('/')

  await test.step('the button is small, covers neither the bar nor the plus, and stays where it is dragged', async () => {
    await expect(tools(page)).toBeVisible()
    const box = await boxOf(tools(page))
    const bar = await boxOf(navigation(page))
    expect(box.y + box.height).toBeLessThan(bar.y)
    expect(box.width).toBeLessThan((await boxOf(page.getByRole('button', { name: he.leaves.new, exact: true }))).width)
    await expectNoAxeViolations(page)

    await dragTo(page, tools(page), 300, 200)
    await expect(menu(page)).toHaveCount(0)
    const moved = await boxOf(tools(page))
    expect(Math.abs(moved.x + moved.width / 2 - 300)).toBeLessThan(4)
    expect(Math.abs(moved.y + moved.height / 2 - 200)).toBeLessThan(4)
    await page.reload()
    const kept = await boxOf(tools(page))
    expect(Math.abs(kept.x - moved.x)).toBeLessThan(2)
    expect(Math.abs(kept.y - moved.y)).toBeLessThan(2)

    // Pushed into the corner, and on a phone turned on its side, it is still wholly on the screen.
    const upright = page.viewportSize()
    if (upright === null) throw new Error('no viewport')
    await dragTo(page, tools(page), upright.width - 1, upright.height - 1)
    await expect(tools(page)).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: upright.height, height: upright.width })
    await expect(tools(page)).toBeInViewport({ ratio: 1 })
    await page.setViewportSize(upright)
    await dragTo(page, tools(page), 40, 400)
  })

  await test.step('she is chosen from the list, and the app is hers', async () => {
    await expect(tab(page, 'manage')).toBeVisible()
    await tools(page).click()
    await menu(page).getByRole('button', { name: he.testingTools.viewAs, exact: true }).click()
    const list = page.getByRole('dialog', { name: he.testingTools.viewAs })
    await list.getByLabel(he.testingTools.search).fill('יעל')
    await expectNoAxeViolations(page)
    await list.getByRole('button', { name: new RegExp(`^${YAEL_NAME}`) }).click()
    await expect(viewing(page)).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(tab(page, 'today')).toHaveAttribute('aria-current', 'page')
    await expect(tab(page, 'manage')).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('a request made now is hers', async () => {
    await openNewLeave(page)
    await choose(page, he.leaves.type, TYPE)
    await typeDate(page, he.leaves.from, '24', '11', '2026')
    await typeDate(page, he.leaves.to, '25', '11', '2026')
    await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await openMyLeaves(page)
    await expect(myRequestRow(page, TYPE).getByText(he.leaves.badgePending, { exact: true })).toBeVisible()
  })

  await test.step('a reload stays with her, and one press returns', async () => {
    await page.reload()
    await expect(viewing(page)).toBeVisible()
    await viewing(page).click()
    await menu(page).getByRole('button', { name: he.testingTools.back, exact: true }).click()
    await expect(tools(page)).toBeVisible()
    await openTab(page, 'manage')
    await expect(managePage(page).getByRole('button', { name: he.soldiers.open, exact: true })).toBeVisible()
  })

  await test.step('a soldier who signs in has no such button', async () => {
    await signOut(page)
    await enterAsYael(page)
    await expect(page.getByRole('button', { name: he.testingTools.open, exact: true })).toHaveCount(0)
  })
})
