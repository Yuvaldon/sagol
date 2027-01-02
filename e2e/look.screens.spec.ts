import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { openOptions } from './support/board.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, signOut, waitForSettledScreen } from './support/workspace.ts'

// One's own presence on both calendars (D-592): a strip at the top of each day over everyone's, or where its reader chose; the whole ground of the day on one's
// own; and the way from the one to the other. Sample data, tests only.

const SETUP_MS = 120_000
const days = (page: Page) => page.getByRole('main').locator('[data-day]')
/** One's own presence, on the first day that has any. */
const own = (page: Page) => days(page).locator('[data-own-day]').first()
const whose = (page: Page, name: string) => page.getByRole('radio', { name, exact: true })

/** How much of a day its presence covers, from top to foot, in shares of the day. */
async function covers(page: Page): Promise<readonly [number, number]> {
  return own(page).evaluate((element): readonly [number, number] => {
    const room = element.parentElement?.getBoundingClientRect() ?? new DOMRect()
    const box = element.getBoundingClientRect()
    // What is cut off its top, and how far under the top the rest is cut.
    const cut = /^inset\((\S+)px \S+ calc\(100% - (\S+)px\)/.exec(getComputedStyle(element).clipPath)
    const [top, foot] = cut === null ? [box.top, box.bottom] : [box.top + Number(cut[1]), box.top + Number(cut[2])]
    return [Math.max(0, top - room.top) / room.height, Math.min(room.height, foot - room.top) / room.height]
  })
}

test.use({ actionTimeout: 8_000 })

test('one’s own days rest over everyone’s calendar, and open into one’s own', async ({ page }) => {
  test.setTimeout(SETUP_MS + 90_000)
  await setUpPlatoon(page)
  await signOut(page)
  await enterAsSoldier(page, COMMANDER)
  await whose(page, he.screens.whoAll).tap()
  await waitForSettledScreen(page)

  await test.step('a strip at the top of the days one is present, and nothing on the others', async () => {
    await expect(own(page)).toHaveAttribute('data-own-day', 'strip')
    const [all, present] = [await days(page).count(), await days(page).locator('[data-own-day]').count()]
    expect(present).toBeGreaterThan(3)
    expect(present).toBeLessThan(all - 3)
    const [top, foot] = await covers(page)
    expect(top).toBe(0)
    expect(foot).toBeLessThan(0.1)
    await expectNoAxeViolations(page)
  })

  await test.step('on one’s own it is the whole day, and it opens by moving and not at once', async () => {
    await page.evaluate(() => {
      // The movement is as long as it takes; the test only asks that there was one.
      document.addEventListener('animationstart', (event) => {
        document.body.setAttribute('data-saw', [document.body.getAttribute('data-saw') ?? '', event.animationName].join(' '))
      })
    })
    await whose(page, he.screens.whoMe).tap()
    await expect(own(page)).toHaveAttribute('data-open', 'true')
    await expect(page.locator('[data-saw*="own-opens"]')).toHaveCount(1)
    await waitForSettledScreen(page)
    await expect.poll(() => covers(page)).toEqual([0, 1])
    await expect(page.locator('[data-rolls], [data-moves="out"]')).toHaveCount(0)
    await expectNoAxeViolations(page)
    await whose(page, he.screens.whoAll).tap()
    await expect(own(page)).toHaveAttribute('data-open', 'false')
    await expect(page.locator('[data-saw*="own-closes"]')).toHaveCount(1)
  })

  await test.step('its reader chooses where it rests, in the options, and the calendar follows at once and remembers', async () => {
    await openOptions(page)
    const places = page.getByRole('radiogroup', { name: he.board.ownRest })
    await expect(places.getByRole('radio')).toHaveCount(3)
    await expectNoAxeViolations(page)
    await places.locator('label').nth(1).tap()
    await expect(own(page)).toHaveAttribute('data-own-day', 'under')
    await page.reload()
    await waitForSettledScreen(page)
    await expect(own(page)).toHaveAttribute('data-own-day', 'under')
    const [top, foot] = await covers(page)
    expect(top).toBeGreaterThan(0.15)
    expect(foot - top).toBeLessThan(0.05)
  })
})
