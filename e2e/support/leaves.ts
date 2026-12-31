import { expect, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../../src/i18n/he/dictionary.ts'
import { capsule, inScreens, addUnit, backToBoard, OWNER, openModule, openTab, waitForSettledScreen } from './workspace.ts'

// What the leave demos share: the board, the drawer, the fields of a form, a type and a new leave. Sample data,
// tests only.

/** Wednesday 11 November 2026, noon in Israel, so the week is 8–14 November whatever day the test runs. */
export const NOW = new Date('2026-11-11T10:00:00Z')

export function board(page: Page) {
  return page.getByRole('region', { name: he.timeline.label })
}

/** A mark's name holds its status between its type and its days (D-119). */
export const MARK_NAME = new RegExp(`, (${he.leaves.statusPending}|${he.leaves.statusApproved}), `)

/** The marks on the board: each is a button named by its type, its status and its days. */
export function leavesOf(page: Page) {
  return board(page).getByRole('button', { name: MARK_NAME })
}

export function drawer(page: Page) {
  return page.getByRole('dialog').last()
}

/** Closes the open drawer, and returns to the board when nothing else is open over it. */
export async function closeDrawer(page: Page) {
  await page.getByRole('button', { name: he.common.close }).click()
  if ((await page.getByRole('dialog').count()) <= 1) await backToBoard(page)
}

/**
 * Picks from a select inside the drawer, or inside `scope` when the drawer holds several of the same name (the rows
 * of a request sheet). What a modal makes inert is still found by role. A new leave's type is a row of chips (D-454):
 * a chip hides its radio inside its label, and a person presses the label.
 */
export async function choose(page: Page, label: string, option: string, scope: Locator = drawer(page)) {
  const chips = scope.getByRole('radiogroup', { name: label, exact: true })
  const select = scope.getByRole('button', { name: new RegExp(`${label}$`) })
  // The form may still be on its way: whichever of the two it shows is waited for.
  await chips.or(select).first().waitFor()
  if ((await chips.count()) > 0) {
    await chips.locator('label').filter({ has: page.getByRole('radio', { name: option, exact: true }) }).click()
    return
  }
  await select.click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

/** A radio, a switch or a checkbox is a hidden input inside its label: a person presses the label. */
export async function press(page: Page, role: 'radio' | 'switch' | 'checkbox', name: string) {
  await drawer(page).locator('label').filter({ has: page.getByRole(role, { name, exact: true }) }).click()
}

export async function typeDate(page: Page, label: string, day: string, month: string, year: string) {
  const field = drawer(page).getByRole('group', { name: label })
  await field.getByRole('spinbutton').first().click()
  await page.keyboard.type(`${day}${month}${year}`)
}

export interface TypeSpec {
  readonly name: string
  readonly group?: string
  readonly color: string
  readonly icon?: string
  readonly marker?: boolean
  readonly requiresReason?: boolean
}

/** Inside the open leave-types drawer. */
export async function createType(page: Page, spec: TypeSpec) {
  await drawer(page).getByRole('button', { name: he.leaveTypes.tabTypes }).click()
  await drawer(page).getByRole('button', { name: he.leaveTypes.new }).first().click()
  await page.getByLabel(he.leaveTypes.name).fill(spec.name)
  if (spec.group !== undefined) await choose(page, he.leaveTypes.group, spec.group)
  if (spec.marker === true) await choose(page, he.leaveTypes.effect, he.leaveTypes.effectAvailable)
  if (spec.requiresReason === true) await press(page, 'switch', he.leaveTypes.requiresReason)
  await press(page, 'radio', spec.color)
  if (spec.icon !== undefined) await press(page, 'radio', spec.icon)
  await page.getByRole('button', { name: he.common.create }).click()
  await expect(drawer(page).getByText(spec.name, { exact: true })).toBeVisible()
}

export interface LeaveSpec {
  readonly type: string
  readonly from: readonly [string, string, string]
  readonly to: readonly [string, string, string]
  readonly reason?: string
  readonly approveNow?: boolean
  /** What to type in the soldier field, then the option to pick; the owner by default. */
  readonly soldier?: readonly [string, string]
}

/** The new-leave form, from the action circle of "היום" (D-455). */
export async function openNewLeave(page: Page) {
  await openTab(page, 'today')
  await (inScreens(page) ? capsule(page) : page.getByRole('button', { name: he.leaves.new, exact: true })).click()
  await expect(drawer(page).getByRole('heading', { name: he.leaves.newTitle })).toBeVisible()
  // A list opened while the form still rises closes again as the form comes to rest, and its option is gone.
  await waitForSettledScreen(page)
}

/** Says who the leave is for. A form for the actor alone has no such field (D-524): the only soldier of a demo is not asked. */
export async function pickSoldier(page: Page, search: string, name: string) {
  await expect(drawer(page).getByRole('textbox', { name: new RegExp(he.leaves.reason) }).first()).toBeVisible()
  const who = drawer(page).getByRole('combobox', { name: he.leaves.soldier })
  if ((await who.count()) === 0) return
  await who.fill(search)
  await page.getByRole('option', { name, exact: true }).click()
}

/**
 * From the action circle of "היום", for the owner, who is the only soldier of these demos, unless `soldier` names
 * another. A request that went through closes its form, and the demo is back on the board; one that was stopped
 * stays in its form.
 */
export async function requestLeave(page: Page, spec: LeaveSpec) {
  await openNewLeave(page)
  const [search, name] = spec.soldier ?? ['דנה', OWNER.name]
  await pickSoldier(page, search, name)
  await choose(page, he.leaves.type, spec.type)
  await typeDate(page, he.leaves.from, ...spec.from)
  await typeDate(page, he.leaves.to, ...spec.to)
  if (spec.reason !== undefined) await drawer(page).getByRole('textbox', { name: new RegExp(he.leaves.reason) }).fill(spec.reason)
  if (spec.approveNow === true) await press(page, 'switch', he.leaves.approveNow)
  await drawer(page).getByRole('button', { name: he.leaves.submit, exact: true }).click()
  const form = page.getByRole('heading', { name: he.leaves.newTitle })
  const closed = await form.waitFor({ state: 'hidden', timeout: 3_000 }).then(
    () => true,
    () => false,
  )
  if (closed && (await page.getByRole('dialog').count()) === 0) await backToBoard(page)
}

/** The rotation of these demos: November 2026, around NOW, so every request of a demo falls in it (D-216). */
export const ROTATION = { name: 'סבב נובמבר', from: ['01', '11', '2026'], to: ['30', '11', '2026'] } as const

/**
 * Opens the demo's rotation from the deployments module, in its only unit (or `unit`), and has `members` serve in it.
 * Creating it goes on to who serves, starting with the unit's soldiers (D-219); each of `members` is then checked.
 */
export async function openRotation(page: Page, members: readonly string[], unit?: string) {
  await openModule(page, he.deployments.open)
  await drawer(page).getByRole('button', { name: he.deployments.new }).first().click()
  await page.getByLabel(he.deployments.name).fill(ROTATION.name)
  if (unit !== undefined) await choose(page, he.deployments.unit, unit)
  await typeDate(page, he.deployments.from, ...ROTATION.from)
  await typeDate(page, he.deployments.to, ...ROTATION.to)
  await page.getByRole('button', { name: he.common.create }).click()
  await expect(drawer(page).getByRole('heading', { name: he.deployments.membersTitle })).toBeVisible()
  // A new rotation holds the whole unit until a list is chosen (D-259, D-222).
  await press(page, 'radio', he.deployments.listed)
  for (const member of members) {
    if (!(await drawer(page).getByRole('checkbox', { name: member, exact: true }).isChecked())) await press(page, 'checkbox', member)
  }
  await drawer(page).getByRole('button', { name: he.common.save }).click()
  await expect(drawer(page).getByRole('list', { name: he.deployments.listLabel })).toContainText(ROTATION.name)
  await closeDrawer(page)
}

/** The demos' unit, for the demos that need one only to hold their rotation. */
export const ROTATION_UNIT = 'מחלקה א'

/** A unit to hold the rotation, then the rotation, with `members` serving (D-216): what a request needs first. */
export async function openRotationInNewUnit(page: Page, members: readonly string[]) {
  await openModule(page, he.units.open)
  await addUnit(page, ROTATION_UNIT)
  await closeDrawer(page)
  await openRotation(page, members)
}
