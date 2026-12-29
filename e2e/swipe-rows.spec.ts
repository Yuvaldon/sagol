import { expect, test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { createRule } from './support/rules.ts'
import { createSoldier } from './support/soldiers.ts'
import { NOW, choose, closeDrawer, createType, drawer, openRotation, requestLeave } from './support/leaves.ts'
import { addUnit, enterAsOwner, expectNoAxeViolations, openModule, openTab, signIn, signOut, OWNER } from './support/workspace.ts'

// The swipe row (D-498): the one quick answer on a request row. A finger drags the row's edge and it locks open over
// ✓ and ✕ past 36 px; one row is open at a time; a tap on the open row closes it; an answer leaves the row and the toast
// takes it back. The keyboard reaches the squares after the row, a hovering pointer opens it, and Escape closes it.
// On the board the open row grows by the impact line, and a soft rule still asks first. Join requests: ✓ and ✕ when
// ready, ✕ alone to review, nothing for a new soldier. Desktop and mobile, RTL, with axe. Sample data, tests only.

const PLATOON = 'מחלקה ב'
const TYPE = 'רגילה'
const IDO = 'עידו שפירא'
const SHIRA = 'שירה שרעבי'
/** The room two squares take (the theme's `swipe-open`). */
const OPEN_PX = 112
/** A frame of a 60 Hz screen, in seconds: the time between two touches of a swipe. */
const FRAME_S = 1 / 60

async function setUp(page: Page) {
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  await openModule(page, he.units.open)
  await addUnit(page, PLATOON)
  await closeDrawer(page)
  for (const name of [IDO, SHIRA]) {
    const [first = name, last = name] = name.split(' ')
    await createSoldier(page, first, last, async () => {
      await choose(page, he.soldiers.unit, PLATOON)
    })
  }
  await openModule(page, he.leaveTypes.open)
  await createType(page, { name: TYPE, color: he.palette.teal })
  await closeDrawer(page)
  await openRotation(page, [IDO, SHIRA])
  await requestLeave(page, { type: TYPE, soldier: ['עידו', IDO], from: ['12', '11', '2026'], to: ['12', '11', '2026'] })
  await requestLeave(page, { type: TYPE, soldier: ['שירה', SHIRA], from: ['14', '11', '2026'], to: ['16', '11', '2026'] })
}

/** A row's own button: its name first, where its squares are named by their answer. */
function rowOf(scope: Locator, name: string) {
  return scope.getByRole('button', { name: new RegExp(`^${name}`) })
}

function square(scope: Locator, answer: string, name: string) {
  return scope.getByRole('button', { name: `${answer} ${name}`, exact: true })
}

async function widthOf(locator: Locator): Promise<number> {
  const box = await locator.boundingBox()
  if (box === null) throw new Error('the row is not on screen')
  return box.width
}

/**
 * A finger drags sideways across a row, by `distance` px toward the inline end (left), through the browser's touch
 * input, as a phone's finger does.
 */
async function swipe(page: Page, row: Locator, distance: number) {
  // A list that is still placing its rows (the movements move to their day) is let settle first.
  let box = await row.boundingBox()
  await expect
    .poll(async () => {
      const now = await row.boundingBox()
      const still = now !== null && box !== null && now.x === box.x && now.y === box.y
      box = now
      return still
    })
    .toBe(true)
  if (box === null) throw new Error('the row is not on screen')
  const y = box.y + box.height / 2
  const from = box.x + box.width * 0.8
  const session = await page.context().newCDPSession(page)
  // Each touch carries its own time, a frame apart: a loaded runner then cannot make the finger slower or faster.
  const begin = Date.now() / 1000
  let frame = 0
  const at = () => begin + FRAME_S * frame++
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: from, y }], timestamp: at() })
  const steps = 8
  for (let step = 1; step <= steps; step++) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from - (distance * step) / steps, y }], timestamp: at() })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: at() })
  await session.detach()
}

/** Whether the row is open: it has shrunk from its inline end by the squares' room. */
async function expectOpen(row: Locator, closedWidth: number) {
  await expect.poll(() => widthOf(row)).toBeLessThanOrEqual(closedWidth - OPEN_PX + 1)
}

async function expectClosed(row: Locator, closedWidth: number) {
  await expect.poll(() => widthOf(row)).toBeGreaterThanOrEqual(closedWidth - 1)
}

test('"בקשות לאישור" answers by a swipe: one row open at a time, the toast takes an approval back', async ({ page, isMobile }) => {
  await setUp(page)
  await openTab(page, 'today')
  const waiting = page.getByRole('region', { name: he.today.approvals })
  const toast = page.getByRole('status').filter({ hasText: new RegExp(`${he.today.approved}|${he.today.rejected}`) })
  const ido = rowOf(waiting, IDO)
  const shira = rowOf(waiting, SHIRA)
  await expect(ido).toBeVisible()
  // On a desktop a pointer rests away from the rows, so none is open by hover while they are measured.
  await page.mouse.move(0, 0)
  const closed = await widthOf(ido)

  await test.step('the circles are gone: each row is one button, with its two squares under it', async () => {
    await expect(waiting.getByRole('listitem')).toHaveCount(2)
    await expect(square(waiting, he.leaves.approve, IDO)).toHaveCount(1)
    await expect(square(waiting, he.leaves.reject, IDO)).toHaveCount(1)
    await expectClosed(ido, closed)
  })

  await test.step('the keyboard reaches the squares after the row, which opens it; Escape closes it', async () => {
    await ido.focus()
    await page.keyboard.press('Tab')
    await expect(square(waiting, he.leaves.approve, IDO)).toBeFocused()
    await expectOpen(ido, closed)
    await page.keyboard.press('Tab')
    await expect(square(waiting, he.leaves.reject, IDO)).toBeFocused()
    await expectNoAxeViolations(page)
    await page.keyboard.press('Escape')
    await expect(ido).toBeFocused()
    await expectClosed(ido, closed)
    // Squares are 56 px wide and the row's full height: touch targets (WCAG 2.5.5).
    await page.keyboard.press('Tab')
    const box = await square(waiting, he.leaves.approve, IDO).boundingBox()
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44)
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44)
    await page.keyboard.press('Escape')
  })

  if (isMobile) {
    await test.step('a short drag springs back; past the lock the row stays open; one row is open at a time', async () => {
      await swipe(page, ido, 20)
      await expectClosed(ido, closed)
      await swipe(page, ido, 60)
      await expectOpen(ido, closed)
      await swipe(page, shira, 60)
      await expectOpen(shira, closed)
      await expectClosed(ido, closed)
    })

    await test.step('a tap on the open row closes it, and opens nothing', async () => {
      await shira.click()
      await expectClosed(shira, closed)
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })

    await test.step('✓ on an open row answers: the row leaves, and "ביטול" in the toast brings it back', async () => {
      await swipe(page, ido, 80)
      await expectOpen(ido, closed)
      await square(waiting, he.leaves.approve, IDO).click()
      await expect(ido).toHaveCount(0)
      await expect(toast).toContainText(he.today.approved)
      await expectNoAxeViolations(page)
      await toast.getByRole('button', { name: he.common.cancel }).click()
      await expect(ido).toBeVisible()
    })
  } else {
    await test.step('a hovering pointer opens the row under it, and only that one', async () => {
      const box = await ido.boundingBox()
      if (box === null) throw new Error('no row')
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await expectOpen(ido, closed)
      const other = await shira.boundingBox()
      if (other === null) throw new Error('no row')
      await page.mouse.move(other.x + other.width / 2, other.y + other.height / 2)
      await expectOpen(shira, closed)
      await expectClosed(ido, closed)
      await page.mouse.move(0, 0)
      await expectClosed(shira, closed)
    })

    await test.step('✓ answers from the hovered row: the row leaves, and "ביטול" in the toast brings it back', async () => {
      const box = await ido.boundingBox()
      if (box === null) throw new Error('no row')
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await expectOpen(ido, closed)
      await square(waiting, he.leaves.approve, IDO).click()
      await expect(ido).toHaveCount(0)
      await expect(toast).toContainText(he.today.approved)
      await expectNoAxeViolations(page)
      await toast.getByRole('button', { name: he.common.cancel }).click()
      await expect(ido).toBeVisible()
    })

    await test.step('a row a pointer opened still opens its request', async () => {
      await shira.click()
      await expect(page.getByRole('dialog', { name: TYPE })).toBeVisible()
      await page.getByRole('dialog', { name: TYPE }).getByRole('button', { name: he.common.close }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })
  }

  await test.step('✕ asks for the rejection first, and the toast says it is done', async () => {
    await square(waiting, he.leaves.reject, SHIRA).press('Enter')
    await expect(page.getByRole('heading', { name: he.leaves.rejectTitle })).toBeVisible()
    await page.getByRole('button', { name: he.leaves.reject, exact: true }).click()
    await expect(toast).toContainText(he.today.rejected)
    await expect(shira).toHaveCount(0)
  })
})

test('the movements: an open request grows by the impact line, and a soft rule still asks', async ({ page, isMobile }) => {
  await setUp(page)
  await createRule(page, { name: 'כולם במחלקה', scope: PLATOON, min: '2' })
  await page.goto('/?view=list&day=2026-11-12')
  const movements = page.getByRole('region', { name: he.board.movements })
  const ido = rowOf(movements, IDO)
  await expect(ido).toBeVisible()
  await page.mouse.move(0, 0)
  // The row can be swiped once the answer of what its actor may do is in: its squares are there then.
  await expect(square(movements, he.leaves.approve, IDO)).toHaveCount(1)

  await test.step('opened, the row says the day approval would take below the rule, and how many would stay', async () => {
    if (isMobile) await swipe(page, ido, 80)
    else {
      await expect(async () => {
        await ido.focus()
        await page.keyboard.press('Tab')
        await expect(square(movements, he.leaves.approve, IDO)).toBeFocused({ timeout: 1_000 })
      }).toPass({ timeout: 10_000 })
    }
    const impact = movements.getByRole('status')
    // The impact line waits for the rules' answer on the request as approved.
    await expect(impact).toContainText(he.board.impactDay, { timeout: 10_000 })
    await expect(impact).toHaveText(/\d+\/\d+/)
    await expectNoAxeViolations(page)
  })

  if (isMobile) {
    await test.step('a scroll closes the open row', async () => {
      const closed = (await widthOf(ido)) + OPEN_PX
      // A finger that scrolls from the row itself: up and down, not sideways.
      const box = await ido.boundingBox()
      if (box === null) throw new Error('the row is not on screen')
      const x = box.x + box.width / 2
      const session = await page.context().newCDPSession(page)
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: box.y + box.height / 2 }] })
      for (let step = 1; step <= 6; step++) {
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: box.y + box.height / 2 - step * 12 }] })
      }
      await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await session.detach()
      await expectClosed(ido, closed)
      await swipe(page, ido, 80)
      await expectOpen(ido, closed)
    })
  }

  await test.step('✓ asks before the rule is broken, and approves after the answer', async () => {
    await square(movements, he.leaves.approve, IDO).click()
    const asking = page.getByRole('alertdialog', { name: he.rules.ackTitle })
    await expect(asking).toContainText('כולם במחלקה')
    await asking.getByRole('button', { name: he.rules.ackConfirm }).click()
    await expect(page.getByRole('status').filter({ hasText: he.today.approved })).toBeVisible()
    // Approved, the leave is no longer a request: its row has no squares.
    await expect(square(movements, he.leaves.approve, IDO)).toHaveCount(0)
    await expect(drawer(page)).toHaveCount(0)
  })
})

test('join requests: ✓ and ✕ when ready, ✕ alone to review, nothing for a new soldier', async ({ page }) => {
  await enterAsOwner(page)
  await openModule(page, he.units.open)
  await addUnit(page, PLATOON)
  await closeDrawer(page)
  await createSoldier(page, 'רותם', 'בר')
  await createSoldier(page, 'נגה', 'לוי', async () => {
    await page.getByLabel(he.soldiers.personalId).fill('1112223')
  })
  const asks = [
    { email: 'rotem@example.test', first: 'רותם', last: 'בר', personalId: null },
    { email: 'noga@example.test', first: 'נגה', last: 'לוי', personalId: '9998887' },
    { email: 'new@example.test', first: 'עומר', last: 'חדש', personalId: null },
  ] as const
  await signOut(page)
  for (const who of asks) {
    await signIn(page, who.email)
    await expect(page).toHaveURL(/\/onboarding$/)
    await page.getByLabel(he.linkRequest.firstName).fill(who.first)
    await page.getByLabel(he.linkRequest.lastName).fill(who.last)
    if (who.personalId !== null) await page.getByLabel(he.linkRequest.personalId).fill(who.personalId)
    await page.getByRole('button', { name: he.linkRequest.submit }).click()
    await expect(page.getByRole('heading', { name: he.linkRequest.waitingTitle })).toBeVisible()
    // Who waits signs out from the waiting screen: there is no tab bar yet.
    await page.getByRole('button', { name: he.account.signOut }).click()
  }
  await signIn(page, OWNER.email)

  await test.step('the card of "היום" swipes as the page does', async () => {
    await openTab(page, 'today')
    const card = page.getByRole('region', { name: he.accountLinks.title })
    await expect(rowOf(card, 'רותם בר')).toBeVisible()
    await expect(square(card, he.manage.joins.approve, 'רותם בר')).toHaveCount(1)
    await expect(square(card, he.accountLinks.reject, 'רותם בר')).toHaveCount(1)
    await expect(square(card, he.manage.joins.approve, 'נגה לוי')).toHaveCount(0)
    await expect(square(card, he.accountLinks.reject, 'נגה לוי')).toHaveCount(1)
    await expect(card.getByRole('button', { name: new RegExp(`^(${he.manage.joins.approve}|${he.accountLinks.reject}) עומר חדש`) })).toHaveCount(0)
    await expectNoAxeViolations(page)
  })

  await test.step('rejecting asks first, by name, and offers no "ביטול"', async () => {
    const card = page.getByRole('region', { name: he.accountLinks.title })
    await square(card, he.accountLinks.reject, 'נגה לוי').press('Enter')
    const asking = page.getByRole('alertdialog', { name: he.accountLinks.rejectTitle })
    await expect(asking).toContainText('נגה לוי')
    await asking.getByRole('button', { name: he.accountLinks.rejectConfirm }).click()
    const said = page.getByRole('status').filter({ hasText: he.manage.joins.rejected })
    await expect(said).toBeVisible()
    await expect(said.getByRole('button', { name: he.common.cancel })).toHaveCount(0)
    await expect(rowOf(card, 'נגה לוי')).toHaveCount(0)
  })
})
