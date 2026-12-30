import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { COMMANDER, SOLDIER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { OWNER, expectNoAxeViolations, signOut, waitForSettledScreen } from './support/workspace.ts'

// The head of "היום" (D-522), with a platoon of 18: the greeting of the hour and the one sentence, for a soldier and for
// whoever approves. RTL, with axe. Sample data, tests only.

const SETUP_MS = 120_000
const main = (page: Page) => page.getByRole('main')

test.use({ actionTimeout: 8_000 })

test('"היום" greets by the hour, and says when its reader leaves or returns', async ({ page }) => {
  test.setTimeout(SETUP_MS + 180_000)
  await setUpPlatoon(page)

  await test.step('whoever approves is greeted too, with the unit under it and no status of their own', async () => {
    await page.goto('/?tab=today')
    await waitForSettledScreen(page)
    await expect(main(page)).toContainText(`${he.today.greetings.noon}, ${OWNER.name.split(' ')[0] ?? ''}`)
    await expect(main(page).getByRole('region', { name: he.today.myStatus })).toHaveCount(0)
    await expect(main(page)).not.toContainText(he.today.onBase)
    await expect(main(page).getByRole('list', { name: he.today.unitDays }).getByRole('listitem')).toHaveCount(7)
    await expectNoAxeViolations(page)
  })

  await signOut(page)
  await enterAsSoldier(page)

  await test.step('a soldier at home reads when they return, by the last day of all their leaves together', async () => {
    await waitForSettledScreen(page)
    // At home by the round until the 13th, and by a leave of her own on the 14th and the 15th.
    await expect(main(page)).toContainText(`${he.today.greetings.noon}, ${SOLDIER.first}`)
    await expect(main(page)).toContainText('חוזר בעוד 4 ימים, ביום ראשון')
    await expect(main(page).getByRole('list', { name: he.myLeaves.nextDaysTitle })).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('at another hour and on another day the words follow', async () => {
    await page.clock.setFixedTime(new Date('2026-11-15T16:30:00Z'))
    await page.reload()
    await waitForSettledScreen(page)
    await expect(main(page)).toContainText(`${he.today.greetings.evening}, ${SOLDIER.first}`)
    await expect(main(page)).toContainText(/חוזר היום, יוצא ב/)
  })

  await test.step('the date and the bell keep their place as the page scrolls', async () => {
    await page.setViewportSize({ width: 360, height: 420 })
    const date = page.getByText('יום ראשון 15.11', { exact: true })
    const before = await date.boundingBox()
    await page.mouse.move(180, 200)
    await page.mouse.wheel(0, 160)
    await page.waitForTimeout(400)
    expect(await date.boundingBox()).toEqual(before)
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false)
  })

  await signOut(page)
  await enterAsSoldier(page, COMMANDER)

  await test.step('a commander has the greeting and their unit', async () => {
    await waitForSettledScreen(page)
    await expect(main(page)).toContainText(COMMANDER.first)
  })
})
