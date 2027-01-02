import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NAMES, PLATOON_UNIT, setUpPlatoon } from './support/platoon.ts'
import { OWNER, expectNoAxeViolations, navigation, openTab, waitForSettledScreen } from './support/workspace.ts'

// Permissions (D-612): the templates, who holds them, until when, and the switch of each, from "ניהול" and from a soldier's card.
test.use({ actionTimeout: 6_000, video: { mode: 'on', size: { width: 824, height: 1678 } }, deviceScaleFactor: 2 })
let began = 0

const SOLDIER = 'חייל'
const DUTY = 'מפקד תורן'
const ITAI = NAMES[2] ?? ''
const NOAM = NAMES[3] ?? ''
const YONATAN = NAMES[4] ?? ''

const main = (page: Page) => page.getByRole('main')
const form = (page: Page) => page.getByRole('dialog')
const label = (scope: Locator, page: Page, role: 'radio' | 'switch' | 'checkbox', name: string) => scope.locator('label').filter({ has: page.getByRole(role, { name, exact: true }) })
const starting = (name: string) => new RegExp(`^${name}`)

/** A screen at rest: nothing moves, and it is read as well as it is seen. */
let shot = 0
let at = ''
let missed = 0
async function picture(page: Page, name: string) {
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme })
    await page.waitForTimeout(350)
    await page.screenshot({ path: `shots/${name}-${scheme}.png` })
  }
  await page.emulateMedia({ colorScheme: 'light' })
}
async function step(page: Page, name: string, run: () => Promise<void>) {
  at = name
  const failed = (error: unknown) => { console.log('MISS', name, String(error).slice(0, 900)) }
  try { await run(); console.log('ok', name) } catch (error) { failed(error); missed += 1; await picture(page, `miss-${String(missed)}`); await page.keyboard.press('Escape'); await page.waitForTimeout(500); await page.keyboard.press('Escape'); await page.waitForTimeout(500) }
}
async function looks(page: Page) {
  await waitForSettledScreen(page)
  shot += 1
  console.log('shot', shot, at)
  await picture(page, String(shot).padStart(2, '0'))
  await page.waitForTimeout(150)
  await expectNoAxeViolations(page)
}
/** To one of the two lists, by its name on top. */
async function toList(page: Page, name: string) {
  await main(page).getByRole('tab', { name, exact: true }).tap()
  await waitForSettledScreen(page)
}
/** Opens the row of an area, or of "על מי", chooses in it, and folds it. */
async function setStep(page: Page, area: string, step: string) {
  await main(page).getByRole('button', { name: starting(area) }).tap()
  await waitForSettledScreen(page)
  await main(page).getByRole('radio', { name: step, exact: true }).tap()
  await main(page).getByRole('button', { name: starting(area) }).tap()
  await expect(main(page).getByRole('button', { name: starting(area) })).toContainText(step)
  await waitForSettledScreen(page)
}
const save = (page: Page) => main(page).getByRole('button', { name: he.access.edit.save, exact: true })
const person = (page: Page, name: string) => main(page).getByRole('list', { name: he.access.peopleLabel }).getByRole('button', { name: starting(name) })
/** Folds a person's row, and waits until what was in it is gone. */
async function fold(page: Page, name: string) {
  await person(page, name).tap()
  await expect(main(page).getByRole('list', { name: he.access.peopleLabel }).getByRole('button', { name: he.access.change, exact: true })).toHaveCount(0)
}
async function pick(page: Page, names: readonly string[]) {
  for (const name of names) await label(form(page), page, 'checkbox', name).or(form(page).locator('label').filter({ hasText: name })).first().tap()
}

test('permissions are given as templates, for good or until a day, and may be switched off', async ({ page }) => {
  test.setTimeout(300_000)
  began = Date.now()
  await setUpPlatoon(page, { asksOnly: true })

  await step(page, '"הרשאות" of "ניהול" has the people and, beside them, the templates; the screens it stands in place of have no row', async () => {
    await openTab(page, 'manage')
    await expect(main(page).getByRole('button', { name: he.access.title, exact: true })).toBeVisible()
    await expect(main(page).getByRole('button', { name: he.roles.open, exact: true })).toHaveCount(0)
    await expect(main(page).getByRole('button', { name: he.grants.open, exact: true })).toHaveCount(0)
    await main(page).getByRole('button', { name: he.access.title, exact: true }).tap()
    await expect(page.getByRole('heading', { level: 1, name: he.access.title })).toBeAttached()
    await expect(person(page, OWNER.name)).toBeVisible()
    await looks(page)
    await toList(page, he.access.templates)
    await looks(page)
  })

  await step(page, 'a template says over whom it is, and becomes the default, which cannot be deleted', async () => {
    await main(page).getByRole('button', { name: starting(SOLDIER) }).tap()
    await expect(page.getByRole('heading', { level: 1, name: SOLDIER })).toBeVisible()
    await looks(page)
    await setStep(page, he.access.reach.title, he.access.reach.self)
    await looks(page)
    await save(page).tap()
    await expect(page.getByText(he.access.edit.saved)).toBeVisible()
    await main(page).getByRole('button', { name: he.common.actions, exact: true }).tap()
    await page.getByRole('button', { name: he.access.edit.makeDefault }).tap()
    await expect(main(page).getByText(he.access.default, { exact: true })).toBeVisible()
    await main(page).getByRole('button', { name: he.common.actions, exact: true }).tap()
    await expect(page.getByRole('button', { name: he.access.edit.copy })).toBeVisible()
    await expect(page.getByRole('button', { name: he.access.edit.remove })).toHaveCount(0)
    await page.keyboard.press('Escape')
    await main(page).getByRole('button', { name: he.shell.back, exact: true }).tap()
  })

  await step(page, 'a new one is a name on top of one that exists, on the one scale', async () => {
    await main(page).getByRole('button', { name: he.access.newTemplate, exact: true }).tap()
    await looks(page)
    await label(form(page), page, 'radio', SOLDIER).tap()
    await form(page).getByRole('textbox', { name: he.access.edit.name }).fill(DUTY)
    await form(page).getByRole('button', { name: he.access.edit.save, exact: true }).tap()
    await expect(page.getByRole('heading', { level: 1, name: DUTY })).toBeVisible()
    await setStep(page, he.access.reach.title, he.access.reach.organization)
    await setStep(page, he.access.areas.requests, he.access.steps.approve)
    await looks(page)
    await save(page).tap()
    await expect(save(page)).toHaveCount(0)
    await main(page).getByRole('button', { name: he.shell.back, exact: true }).tap()
  })

  await step(page, 'it is given to several at once, and a line says what it takes the place of', async () => {
    await toList(page, he.access.title)
    await main(page).getByRole('button', { name: he.access.new, exact: true }).tap()
    await looks(page)
    await pick(page, [ITAI, NOAM])
    await form(page).getByRole('button', { name: he.request.chosen, exact: true }).tap()
    await label(form(page), page, 'radio', DUTY).tap()
    await expect(form(page).getByRole('status')).toContainText([he.access.give.instead, SOLDIER].join(''))
    await looks(page)
    await form(page).getByRole('button', { name: he.access.give.save, exact: true }).tap()
    await expect(page.getByText(he.access.saved)).toBeVisible()
    await expect(person(page, ITAI)).toContainText(DUTY)
    await expect(person(page, NOAM)).toContainText(DUTY)
  })

  await step(page, 'a person opens in their place, and the switch keeps what it turns off', async () => {
    await person(page, ITAI).tap()
    await looks(page)
    const on = main(page).getByRole('switch', { name: he.access.on })
    await expect(on).toBeChecked()
    await label(main(page), page, 'switch', he.access.on).tap()
    await expect(main(page).getByRole('switch', { name: he.access.off })).not.toBeChecked()
    await looks(page)
    await person(page, ITAI).tap()
    await expect(person(page, ITAI)).toContainText(he.access.off)
    await person(page, ITAI).tap()
    await label(main(page), page, 'switch', he.access.off).tap()
    await expect(on).toBeChecked()
    await fold(page, ITAI)
  })

  await step(page, 'one with an end is added to what stands, and shows until when', async () => {
    await main(page).getByRole('button', { name: he.access.search, exact: true }).tap()
    await main(page).getByRole('searchbox').fill(YONATAN)
    await person(page, YONATAN).tap()
    await main(page).getByRole('button', { name: he.access.change, exact: true }).tap()
    await form(page).getByRole('radio', { name: he.access.give.dated, exact: true }).tap()
    await form(page).getByRole('gridcell', { name: /14 בנובמבר/ }).tap()
    await label(form(page), page, 'radio', DUTY).tap()
    await expect(form(page).getByRole('status')).toContainText(he.access.give.addedTo)
    await looks(page)
    await form(page).getByRole('button', { name: he.access.give.save, exact: true }).tap()
    await expect(page.getByText(he.access.saved)).toBeVisible()
    await looks(page)
    await expect(main(page).getByText(/14\.11/)).toBeVisible()
    await fold(page, YONATAN)
    await main(page).getByRole('button', { name: he.access.search, exact: true }).tap()
    await expect(person(page, YONATAN)).toContainText('14.11')
  })

  await step(page, 'film', async () => {
    await page.addStyleTag({ content: 'aside.under-dialogs{display:none!important}' })
    await page.waitForTimeout(3500)
    console.log('FILM', (Date.now() - began) / 1000)
    await page.waitForTimeout(700)
    await person(page, ITAI).tap()
    await page.waitForTimeout(2100)
    await label(main(page), page, 'switch', he.access.on).tap()
    await page.waitForTimeout(1900)
    await label(main(page), page, 'switch', he.access.off).tap()
    await page.waitForTimeout(1700)
    await person(page, ITAI).tap()
    await page.waitForTimeout(1500)
    console.log('CUT', (Date.now() - began) / 1000)
  })

  await step(page, 'the last one who runs the permissions cannot switch themself off', async () => {
    await person(page, OWNER.name).tap()
    await label(main(page), page, 'switch', he.access.on).tap()
    await expect(page.getByText(he.issues.lastAccessManager)).toBeVisible()
    await expect(main(page).getByRole('switch', { name: he.access.on })).toBeChecked()
    await looks(page)
    await fold(page, OWNER.name)
  })

  await step(page, 'a template leads to the people who hold it, and ending it puts the default back', async () => {
    await toList(page, he.access.templates)
    await main(page).getByRole('button', { name: starting(DUTY) }).tap()
    await main(page).getByRole('button', { name: /^3/ }).tap()
    await expect(main(page).getByRole('list', { name: he.access.peopleLabel }).getByRole('listitem')).toHaveCount(3)
    await looks(page)
    await person(page, NOAM).tap()
    await main(page).getByRole('button', { name: he.access.end, exact: true }).tap()
    await page.getByRole('alertdialog').getByRole('button', { name: he.access.end, exact: true }).tap()
    await expect(person(page, NOAM)).toHaveCount(0)
  })

  await step(page, 'their card says what they hold', async () => {
    await page.goto('/')
    await navigation(page).getByRole('button', { name: starting(he.screens.people) }).tap()
    await main(page).getByRole('tab', { name: he.screens.people }).tap()
    await waitForSettledScreen(page)
    await main(page).getByRole('list', { name: he.manage.people.listLabel }).getByRole('button', { name: starting(ITAI) }).tap()
    await expect(main(page).getByText(PLATOON_UNIT).first()).toBeVisible()
    await main(page).getByRole('button', { name: starting(DUTY) }).tap()
    await expect(form(page)).toContainText(ITAI)
    await looks(page)
  })
})
