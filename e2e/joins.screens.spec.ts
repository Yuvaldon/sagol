import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { drawer } from './support/leaves.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { ORGANIZATION, OWNER, capsule, expectNoAxeViolations, navigation, openModule, openProfile, signIn, signOut, waitForSettledScreen } from './support/workspace.ts'

// Who wants to join, answered in the row (D-549), from the entry that asked (D-548).

/** A soldier of the platoon who types another number than the one the list holds for him. */
const KNOWN = { email: 'known@example.test', name: 'איתי כהן', typed: '9988776' }
const NEW = { email: 'new@example.test', name: 'דור חדש', typed: '7770001' }

const main = (page: Page) => page.getByRole('main')
/** The row of who asks to join; the same soldier may have a leave waiting under it. */
const row = (page: Page, name: string) => main(page).getByRole('button', { name: new RegExp(`^${name}`) }).filter({ hasText: he.screens.asksToJoin })

async function asks(page: Page, who: { readonly email: string; readonly name: string; readonly typed: string }) {
  await signIn(page, who.email, who.name)
  // The name comes from the account, and the last digit sends it all.
  await expect(page.getByRole('heading', { name: new RegExp(`^${he.entry.hi} ${who.name.split(' ')[0] ?? ''}`) })).toBeVisible()
  await page.getByLabel(he.entry.personalId).pressSequentially(who.typed)
  await expect(page.getByRole('heading', { name: he.entry.waitingTitle })).toBeVisible()
  await waitForSettledScreen(page)
  await expectNoAxeViolations(page)
  // It waits the same way the next time the app opens.
  await page.reload()
  await expect(page.getByRole('heading', { name: he.entry.waitingTitle })).toBeVisible()
  await page.getByRole('button', { name: he.entry.otherAccount }).tap()
}

test('one who asks to join is answered where the request stands, by what does not match', async ({ page }) => {
  test.setTimeout(300_000)
  await setUpPlatoon(page)
  await signOut(page)
  await asks(page, KNOWN)
  await asks(page, NEW)
  await signIn(page, OWNER.email)
  await navigation(page).getByRole('button', { name: new RegExp(`^${he.screens.people}`) }).tap()

  await test.step('they are first in the list, and a press opens the question in its place', async () => {
    await expect(main(page).getByRole('listitem').first()).toContainText(he.screens.asksToJoin)
    await row(page, KNOWN.name).tap()
    await expect(row(page, KNOWN.name)).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(main(page).getByText(he.screens.join.personalId, { exact: true })).toBeVisible()
    await expect(main(page).getByText(KNOWN.typed)).toBeVisible()
    await waitForSettledScreen(page)
    await expectNoAxeViolations(page)
  })

  await test.step('"someone else" puts another soldier in the question, and answers nothing', async () => {
    await main(page).getByRole('button', { name: he.screens.join.someoneElse }).tap()
    await drawer(page).getByRole('searchbox').fill('נדב')
    await expectNoAxeViolations(page)
    await drawer(page).getByRole('button', { name: /^נדב/ }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(main(page).getByText(he.screens.join.name, { exact: true })).toBeVisible()
    await main(page).getByRole('button', { name: he.screens.join.someoneElse }).tap()
    await drawer(page).getByRole('button', { name: KNOWN.name, exact: true }).tap()
    await main(page).getByRole('button', { name: `${he.screens.join.thisIs} ${KNOWN.name}`, exact: true }).tap()
    await expect(row(page, KNOWN.name)).toHaveCount(0)
  })

  await test.step('one the unit does not know is added to the unit of who answers', async () => {
    await row(page, NEW.name).tap()
    await expect(main(page).getByText(he.screens.join.nobody, { exact: true })).toBeVisible()
    await main(page).getByRole('button', { name: `${he.screens.join.addTo}${ORGANIZATION}`, exact: true }).tap()
    await expect(row(page, NEW.name)).toHaveCount(0)
  })

  await test.step('the tools have no second door to what waits, and the linked accounts are among the settings', async () => {
    await (await openProfile(page)).getByRole('button', { name: he.navigation.tab, exact: true }).tap()
    const tool = (name: string) => main(page).getByRole('button', { name, exact: true })
    await expect(tool(he.soldiers.open)).toBeVisible()
    await expect(tool(he.inbox.open)).toHaveCount(0)
    await expect(tool(he.accountLinks.open)).toHaveCount(0)
    await openModule(page, new RegExp(`^${he.accountLinks.linkedTitle}`))
    await expect(drawer(page).getByText(KNOWN.email)).toBeVisible()
    await expect(drawer(page).getByRole('button', { name: new RegExp(`^${he.accountLinks.unlink}`) }).first()).toBeVisible()
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
  })

  await signOut(page)
  await signIn(page, KNOWN.email)
  await expect(capsule(page)).toBeVisible()
})
