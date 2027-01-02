import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { drawer } from './support/leaves.ts'
import { SOLDIER, setUpPlatoon } from './support/platoon.ts'
import { expectNoAxeViolations, navigation, openModule, waitForSettledScreen } from './support/workspace.ts'

// A tag with its icon, and a soldier's profile in their own row (D-546, D-547), for who defines the unit.

const NAME = `${SOLDIER.first} ${SOLDIER.last}`
const NEW_TAG = 'סטודנט'
// A press that never lands says so, and does not wait for the whole run.
test.use({ actionTimeout: 15_000 })

const MILITARY = 'צבאי'
const PERSONAL = 'אישי'
const DRIVER = 'נהג האמר'

const main = (page: Page) => page.getByRole('main')
async function goTo(page: Page, place: string) {
  await navigation(page).getByRole('button', { name: new RegExp(`^${place}`) }).tap()
  await waitForSettledScreen(page)
}
const people = (page: Page) => main(page).getByRole('list', { name: he.manage.people.listLabel })
const topOf = async (row: Locator) => (await row.boundingBox())?.y ?? Number.NaN

test('a tag takes its look from its category, and a soldier opens, and is edited, in their own row', async ({ page }) => {
  test.setTimeout(300_000)
  await setUpPlatoon(page)

  await test.step('a new tag is of the first category, and its icon goes with the category it belongs to', async () => {
    await openModule(page, he.tags.open)
    await drawer(page).getByRole('button', { name: he.tags.new }).first().tap()
    await expect(drawer(page).getByRole('heading')).toHaveText(he.tags.newTitle)
    await drawer(page).getByLabel(he.tags.name).fill(NEW_TAG)
    await expect(drawer(page).getByRole('radio', { name: MILITARY, exact: true })).toBeChecked()
    const icon = (name: string) => drawer(page).getByRole('button', { name, exact: true })
    await icon(he.tagIcons.rifle).tap()
    await expect(icon(he.tagIcons.rifle)).toHaveAttribute('aria-pressed', 'true')
    await expectNoAxeViolations(page)
    await icon(he.tagIcons.rifle).tap()
    await expect(icon(he.tagIcons.rifle)).toHaveAttribute('aria-pressed', 'false')
    await drawer(page).getByRole('radio', { name: PERSONAL, exact: true }).tap()
    await expect(icon(he.tagIcons.rifle)).toHaveCount(0)
    await icon(he.tagIcons.studies).tap()
    await drawer(page).getByRole('button', { name: he.common.create, exact: true }).tap()
    await expect(drawer(page).getByRole('list', { name: PERSONAL })).toContainText(NEW_TAG)
    await expectNoAxeViolations(page)
  })

  const row = people(page).getByRole('listitem').filter({ has: page.getByRole('button', { name: new RegExp(`^${NAME}`) }) })
  const name = people(page).getByRole('button', { name: new RegExp(`^${NAME}`) })

  await test.step('their row comes up to the top as it opens, keeps the name there, and goes back to its place as it folds', async () => {
    await page.goto('/')
    await goTo(page, he.screens.people)
    await main(page).getByRole('tab', { name: he.screens.people }).tap()
    await waitForSettledScreen(page)
    const before = await topOf(name)
    await name.tap()
    await waitForSettledScreen(page)
    const top = await topOf(name)
    expect(top).toBeLessThan(before)
    await expect(row.getByRole('link', { name: '050-0000000' })).toBeVisible()
    await expect(row.getByText(SOLDIER.personalId)).toBeVisible()
    await expectNoAxeViolations(page)
    // Another that opens takes its place, at the same height.
    const other = people(page).getByRole('button', { expanded: false }).first()
    await other.evaluate((element) => {
      element.scrollIntoView({ block: 'center' })
    })
    await other.tap()
    await waitForSettledScreen(page)
    await expect(name).toHaveAttribute('aria-expanded', 'false')
    // The list goes there frame by frame, which no animation of the page tells of.
    await expect.poll(async () => Math.abs((await topOf(people(page).getByRole('button', { expanded: true }).first())) - top)).toBeLessThan(2)
    // The phone's back folds it, and stays on the screen.
    await page.goBack()
    await waitForSettledScreen(page)
    await expect(people(page).getByRole('button', { expanded: true })).toHaveCount(0)
    await expect(main(page).getByRole('tab', { name: he.screens.people })).toHaveAttribute('aria-selected', 'true')
  })

  await test.step('an edit takes the same place: the name, the tags, the phone and the rank, and one press saves them', async () => {
    await name.tap()
    await row.getByRole('button', { name: he.common.actions, exact: true }).tap()
    const actions = page.getByRole('dialog', { name: he.common.actions }).getByRole('button')
    await expect(actions).toHaveText([he.common.edit, he.manage.move.one, he.manage.archive.move])
    await expectNoAxeViolations(page)
    await actions.filter({ hasText: he.common.edit }).tap()
    const edit = main(page).getByRole('region', { name: NAME })
    await expect(edit.getByLabel(he.soldiers.lastName)).toHaveValue(SOLDIER.last)
    await expect(name).toHaveCount(0)
    await expectNoAxeViolations(page)
    await edit.getByRole('button', { name: he.profile.tagAdd, exact: true }).tap()
    await drawer(page).getByRole('button', { name: DRIVER, exact: true }).tap()
    await drawer(page).getByRole('radio', { name: PERSONAL, exact: true }).tap()
    await drawer(page).getByRole('button', { name: NEW_TAG, exact: true }).tap()
    await expectNoAxeViolations(page)
    await drawer(page).getByRole('button', { name: he.profile.tagsReady, exact: true }).tap()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await edit.getByRole('button', { name: `${he.profile.tagRemove} ${NEW_TAG}` }).tap()
    await edit.getByLabel(he.soldiers.phone).fill('050-0000001')
    await edit.getByRole('button', { name: new RegExp(`^${he.screens.rank}`) }).tap()
    await edit.getByText('מפקד מחלקה', { exact: true }).tap()
    await edit.getByRole('button', { name: he.profile.save, exact: true }).tap()
    await expect(edit).toHaveCount(0)
    await expect(row.getByRole('list', { name: he.soldiers.tagsTitle })).toHaveText(DRIVER)
    await expect(row.getByRole('link', { name: '050-0000001' })).toBeVisible()
    await expect(row.getByText('מפקד מחלקה')).toBeVisible()
  })
})
