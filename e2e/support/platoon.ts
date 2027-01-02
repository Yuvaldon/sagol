import { expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { dictionary as he } from '../../src/i18n/he/dictionary.ts'
import { NOW, choose, closeDrawer, createType, drawer, openNewLeave, openRotation, press, typeDate } from './leaves.ts'
import { leavesFile, type LoadLeave } from './load.ts'
import { OWNER, addUnit, backToBoard, capsule, enterAsOwner, inScreens, openModule, signIn, tab } from './workspace.ts'

// A platoon of the pilot's size as staging has it: its roles, two halves who take turns at home, each turn entered as
// one collective leave (D-012), leaves with a reason, a duty and requests that wait. Invented people, tests only.

export const PLATOON_UNIT = 'מחלקה 1'
export const REQUEST = 'בקשה אישית'
export const DUTY = 'תורנות מטבח'
export const SOLDIER = { first: 'יעל', last: 'סלע', personalId: '6677889', email: 'yael.s@example.test' }
export const COMMANDER = { first: 'אורן', last: 'ברק', personalId: '6677890', email: 'oren.b@example.test' }
/** A name no column has room for. */
export const LONG_NAME = 'אלכסנדר בן דוד אוחיון'
const FIRST = ['איתי', 'נועם', 'יונתן', 'עומר', 'אורי', 'דניאל', 'אריאל', 'יואב', 'רועי', 'עידו', 'תומר', 'אלון', 'נדב', 'איתמר', 'עמית', 'אלכסנדר']
const LAST = ['כהן', 'לוי', 'מזרחי', 'פרץ', 'ביטון', 'אברהם', 'פרידמן', 'דהן', 'שפירא', 'אזולאי', 'מלכה', 'חדד', 'גבאי', 'קליין', 'רוזן', 'בן דוד אוחיון']
export const NAMES: readonly string[] = [SOLDIER, COMMANDER, ...FIRST.map((first, index) => ({ first, last: LAST[index] ?? '' }))].map((one) => `${one.first} ${one.last}`)

/** The type of a turn at home, as a list of types names it: its group, then its own name. */
const ROUND_TYPE = `${he.onboarding.rotationGroupName} · ${he.leaveTypes.rotationTypeName}`

type Day = readonly [string, string, string]
interface Turn {
  readonly name: string
  readonly half: 0 | 1
  readonly from: Day
  readonly to: Day
}
const TURNS: readonly Turn[] = [
  { name: 'סבב א 1', half: 1, from: ['01', '11', '2026'], to: ['06', '11', '2026'] },
  { name: 'סבב ב 1', half: 0, from: ['08', '11', '2026'], to: ['13', '11', '2026'] },
  { name: 'סבב א 2', half: 1, from: ['15', '11', '2026'], to: ['20', '11', '2026'] },
  { name: 'סבב ב 2', half: 0, from: ['22', '11', '2026'], to: ['27', '11', '2026'] },
]

const pairs = (text: string) => text.split(', ').map((pair) => ({ resource: pair.split(':')[0], action: pair.split(':')[1] }))
const SOLDIER_PAIRS = pairs('leave_comments:create, leave_comments:view, leave_types:view, leaves:create, leaves:delete, leaves:update, leaves:view, presence:view, soldiers:view')
/** A soldier who asks and changes nothing themself, as the pilot's own are (D-557). */
const ASKING_PAIRS = SOLDIER_PAIRS.filter(({ resource, action }) => resource !== 'leaves' || (action !== 'update' && action !== 'delete'))
const COMMANDER_PAIRS = pairs(
  'deployments:view, internal_comments:create, internal_comments:view, leave_comments:create, leave_comments:view, leave_types:view, leaves:approve, leaves:create, leaves:update, leaves:view, memberships:view, presence:view, soldiers:view, tags:view',
)

interface Row {
  readonly id: string
  readonly name?: string
  readonly first_name?: string
  readonly last_name?: string
}

async function exported(page: Page): Promise<Readonly<Record<'units' | 'soldiers' | 'deployments' | 'leave_types', readonly Row[]>>> {
  await openModule(page, he.transfer.open)
  const download = page.waitForEvent('download')
  await drawer(page).getByRole('button', { name: he.transfer.export }).click()
  const file: { readonly tables: Readonly<Record<'units' | 'soldiers' | 'deployments' | 'leave_types', readonly Row[]>> } = JSON.parse(await readFile(await (await download).path(), 'utf8'))
  await closeDrawer(page)
  return file.tables
}

async function load(page: Page, text: string) {
  await openModule(page, he.transfer.open)
  await drawer(page).locator('input[type=file]').setInputFiles({ name: 'platoon.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await drawer(page).getByRole('button', { name: he.transfer.import, exact: true }).click()
  await expect(drawer(page).getByText(new RegExp(he.transfer.importedCount))).toBeVisible()
  await closeDrawer(page)
}

function idOf(rows: readonly Row[], name: string): string {
  const row = rows.find((one) => one.name === name || `${one.first_name ?? ''} ${one.last_name ?? ''}` === name)
  if (row === undefined) throw new Error(`the export has no ${name}`)
  return row.id
}

/** One turn at home of a half, entered as a person enters it: one form for all of them. */
async function enterTurn(page: Page, { name, half, from, to }: Turn) {
  if (inScreens(page)) {
    // The small form of the two screens asks for a request, and a turn at home is not one: it is entered from the rotation (D-544).
    await openModule(page, he.deployments.open)
    await drawer(page).getByRole('button', { name: he.common.actions }).click()
    await page.getByRole('menuitem', { name: he.deployments.addTurn }).click()
  } else {
    await openNewLeave(page)
    await drawer(page).getByRole('button', { name: he.leaves.collective }).click()
  }
  await page.getByLabel(he.leaves.batchName).fill(name)
  for (const [index, soldier] of NAMES.entries()) if (index % 2 === half) await press(page, 'checkbox', soldier)
  await choose(page, he.leaves.type, ROUND_TYPE)
  await typeDate(page, he.leaves.from, ...from)
  await typeDate(page, he.leaves.to, ...to)
  // On already where there is no default of one's own to choose (D-589).
  if (!inScreens(page)) await press(page, 'switch', he.leaves.approveNow)
  await expect(page.getByRole('switch', { name: he.leaves.approveNow })).toBeChecked()
  await drawer(page).getByRole('button', { name: he.leaves.batchSubmit }).click()
  await expect(drawer(page)).toHaveCount(0)
  await backToBoard(page)
}

/** The platoon in a rotation of November 2026, around NOW, as its owner left it. The owner is still signed in. */
export async function setUpPlatoon(page: Page, { asksOnly = false }: { readonly asksOnly?: boolean } = {}) {
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  await openModule(page, he.units.open)
  await addUnit(page, PLATOON_UNIT)
  await closeDrawer(page)
  await openModule(page, he.leaveTypes.open)
  await createType(page, { name: REQUEST, color: he.palette.teal, icon: he.icons.family })
  await createType(page, { name: DUTY, color: he.palette.amber, icon: he.icons.mission, marker: true })
  await closeDrawer(page)
  const unit = idOf((await exported(page)).units, PLATOON_UNIT)
  const id = () => crypto.randomUUID()
  const rank = { commander: id(), fighter: id() }
  const role = { commander: id(), soldier: id() }
  const tags = { military: id(), personal: id() }
  const scope = { anchor_steps: null, anchor_unit_id: null, anchor_level_id: null, anchor_soldier_id: null }
  const people = [
    { ...SOLDIER, rank: rank.fighter },
    { ...COMMANDER, rank: rank.commander },
    ...FIRST.map((first, index) => ({ first, last: LAST[index] ?? '', personalId: String(9_800_001 + index), email: null, rank: rank.fighter })),
  ]
  await load(
    page,
    JSON.stringify({
      operations: [
        { command: 'create_command_rank', input: { id: rank.commander, title: 'מפקד מחלקה', short_title: 'מ״מ', seniority: 40, color_key: 'amber' } },
        { command: 'create_command_rank', input: { id: rank.fighter, title: 'לוחם', short_title: 'לוחם', seniority: 10, color_key: 'gray' } },
        { command: 'create_role', input: { id: role.commander, name: 'מפקד', description: null, color_key: 'amber', permissions: COMMANDER_PAIRS } },
        { command: 'create_role', input: { id: role.soldier, name: 'חייל', description: null, color_key: 'gray', permissions: asksOnly ? ASKING_PAIRS : SOLDIER_PAIRS } },
        { command: 'create_rank_role_binding', input: { id: id(), command_rank_id: rank.commander, role_id: role.commander, anchor_type: 'home_unit', ...scope, include_descendants: true, subject_rank_constraint: 'junior' } },
        { command: 'create_rank_role_binding', input: { id: id(), command_rank_id: rank.commander, role_id: role.soldier, anchor_type: 'self', ...scope, include_descendants: false, subject_rank_constraint: 'any' } },
        { command: 'create_rank_role_binding', input: { id: id(), command_rank_id: rank.fighter, role_id: role.soldier, anchor_type: 'self', ...scope, include_descendants: false, subject_rank_constraint: 'any' } },
        { command: 'create_tag_category', input: { id: tags.military, name: 'צבאי', selection_mode: 'multiple', default_lifetime: 'persistent', color_key: 'green', sort_order: 0 } },
        { command: 'create_tag_category', input: { id: tags.personal, name: 'אישי', selection_mode: 'multiple', default_lifetime: 'persistent', color_key: 'amber', sort_order: 1 } },
        { command: 'create_tag', input: { id: id(), category_id: tags.military, name: 'נהג האמר', color_key: null, icon_key: 'truck', sort_order: 0 } },
        { command: 'create_tag', input: { id: id(), category_id: tags.military, name: 'מפעיל רחפן', color_key: null, icon_key: 'drone', sort_order: 1 } },
        { command: 'create_tag', input: { id: id(), category_id: tags.personal, name: 'נשוי', color_key: null, icon_key: 'ring', sort_order: 0 } },
        ...people.map((one) => ({
          command: 'create_soldier',
          input: {
            id: id(), first_name: one.first, last_name: one.last, nickname: null, command_rank_id: one.rank, status: 'active', properties: {},
            private: { personal_id: one.personalId, invite_email: one.email, phone: one.email === null ? null : '050-0000000' },
            membership: { id: id(), unit_id: unit, valid_from: '2026-11-01' },
          },
        })),
      ],
    }),
  )
  await openRotation(page, [...NAMES, OWNER.name])
  for (const turn of TURNS) await enterTurn(page, turn)
  const tables = await exported(page)
  const rotation = idOf(tables.deployments, 'סבב נובמבר')
  const request = idOf(tables.leave_types, REQUEST)
  const duty = idOf(tables.leave_types, DUTY)
  const leave = (index: number, typeId: string, from: string, to: string, reason: string | null): LoadLeave => ({ soldierId: idOf(tables.soldiers, NAMES[index] ?? ''), typeId, from, to, reason })
  await load(
    page,
    leavesFile(
      [
        // Right after a turn at home; on its own; one day alone; and a duty on a day present.
        leave(0, request, '2026-11-14', '2026-11-15', 'חתונה של אח'),
        leave(3, request, '2026-11-10', '2026-11-12', 'תור לרופא שיניים שנקבע לפני חצי שנה'),
        leave(5, request, '2026-11-13', '2026-11-13', 'מבחן'),
        leave(7, duty, '2026-11-11', '2026-11-12', null),
      ],
      rotation,
    ),
  )
  await load(
    page,
    leavesFile(
      [
        leave(2, request, '2026-11-17', '2026-11-19', 'אירוע משפחתי'),
        leave(4, request, '2026-11-14', '2026-11-14', 'סידורים'),
        leave(9, request, '2026-11-12', '2026-11-14', 'אירוע משפחתי'),
      ],
      rotation,
    ).replaceAll('"as_approved":true', '"as_approved":false'),
  )
}

/** A soldier of the platoon signs in; the personal number and the invite email link them without a reviewer. */
export async function enterAsSoldier(page: Page, soldier: { readonly email: string; readonly first: string; readonly last: string; readonly personalId: string } = SOLDIER) {
  await signIn(page, soldier.email)
  await expect(page).toHaveURL(/\/onboarding/)
  if (inScreens(page)) {
    await page.getByLabel(he.entry.fullName).fill(`${soldier.first} ${soldier.last}`)
    // The last digit sends it.
    await page.getByLabel(he.entry.personalId).fill(soldier.personalId)
    await expect(capsule(page)).toBeVisible()
    return
  }
  await page.getByLabel(he.linkRequest.firstName).fill(soldier.first)
  await page.getByLabel(he.linkRequest.lastName).fill(soldier.last)
  await page.getByLabel(he.linkRequest.personalId).fill(soldier.personalId)
  await page.getByRole('button', { name: he.linkRequest.submit, exact: true }).click()
  await expect(tab(page, 'today')).toHaveAttribute('aria-current', 'page')
}
