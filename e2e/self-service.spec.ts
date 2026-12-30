import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { TYPE, YAEL, enterAsYael, setUpFighter, signOut } from './support/fighter.ts'
import { choose, closeDrawer, drawer, typeDate, openNewLeave } from './support/leaves.ts'
import { OWNER, expectNoAxeViolations, signIn, openMyLeaves, myRequestRow, myRequestsList, openRequests, requestsList, backToBoard } from './support/workspace.ts'

// V11's demo: a fighter links on their own, asks for a leave from "my requests", comments on it, the owner approves
// it in the inbox, and the fighter sees it approved (D-167). On desktop and mobile, RTL, with axe. Sample data, tests
// only.

function openList(page: Page) {
  return myRequestsList(page)
}

test('a fighter asks for a leave from "my requests", and sees it approved', async ({ page }) => {
  await setUpFighter(page)
  await signOut(page)
  await enterAsYael(page)

  await test.step('Yael lands on "היום", and "my requests" starts empty', async () => {
    await expect(page.getByRole('main').getByText(he.today.onBase, { exact: true })).toBeVisible()
    await expect(page.getByRole('region', { name: he.today.myRequest })).toHaveCount(0)
    await expectNoAxeViolations(page)
    await openMyLeaves(page)
    await expect(openList(page).getByText(he.me.noOpenRequests)).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('the new request asks for no name, since it is her own, and waits for approval', async () => {
    await openNewLeave(page)
    await expect(drawer(page).getByRole('heading', { name: he.leaves.newTitle })).toBeVisible()
    // Who asks for themself alone is not asked who (D-524).
    await expect(drawer(page).getByRole('combobox', { name: he.leaves.soldier })).toHaveCount(0)
    await choose(page, he.leaves.type, TYPE)
    await typeDate(page, he.leaves.from, '15', '11', '2026')
    await typeDate(page, he.leaves.to, '16', '11', '2026')
    await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).click()
    await expect(drawer(page)).toBeHidden()
    await openMyLeaves(page)
    await expect(myRequestRow(page, TYPE).getByText(he.leaves.badgePending, { exact: true })).toBeVisible()
    await expectNoAxeViolations(page)
  })

  await test.step('a row opens the details, where Yael comments', async () => {
    await openList(page).getByRole('button', { name: new RegExp(TYPE) }).click()
    await expect(page).toHaveURL(/panel=leaves&(tab=\w+&)?entity=[0-9a-f-]{36}/)
    await drawer(page).getByRole('textbox', { name: he.leaves.commentLabel }).fill('חתונה של אח')
    await drawer(page).getByRole('button', { name: he.leaves.commentAdd }).click()
    await expect(drawer(page).getByRole('list', { name: he.leaves.threadTitle })).toContainText('חתונה של אח')
    await closeDrawer(page)
  })

  await test.step('the owner approves it in the inbox', async () => {
    await signOut(page)
    await signIn(page, OWNER.email)
    await openRequests(page)
    const list = requestsList(page)
    await expect(list.getByText(`${YAEL.first} ${YAEL.last}`)).toBeVisible()
    // The row's ✓ is a square under it; the keyboard reaching it opens the row (D-498).
    await list.getByRole('button', { name: he.leaves.approve }).press('Enter')
    await expect(page.getByText(he.inbox.emptyPendingTitle)).toBeVisible()
    await backToBoard(page)
  })

  await test.step('Yael sees it approved', async () => {
    await signOut(page)
    await signIn(page, YAEL.email)
    await openMyLeaves(page)
    await expect(myRequestRow(page, TYPE).getByText(he.leaves.badgeApproved, { exact: true })).toBeVisible()
    await expectNoAxeViolations(page)
  })
})
