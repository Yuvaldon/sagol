import { test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NOW } from './support/leaves.ts'
import { COMMANDER, enterAsSoldier, setUpPlatoon } from './support/platoon.ts'
import { enterAsOwner, openProfile, signOut, waitForSettledScreen } from './support/workspace.ts'

// Pictures only, invented people (throwaway branch).
test.use({ actionTimeout: 4_000 })
const HIDE = 'aside.under-dialogs{display:none!important}'

function shooter(page: Page) {
  return async (name: string, schemes: readonly ('light' | 'dark')[] = ['light', 'dark']) => {
    await page.addStyleTag({ content: HIDE }).catch(() => undefined)
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme })
      await waitForSettledScreen(page).catch(() => undefined)
      await page.waitForTimeout(450)
      await page.screenshot({ path: `shots/${scheme}-${name}.png` })
    }
    await page.emulateMedia({ colorScheme: 'light' })
  }
}

test('centre', async ({ page }) => {
  test.setTimeout(300_000)
  page.on('pageerror', (error) => { console.log('ERROR', error.message) })
  await page.clock.setFixedTime(NOW)
  await enterAsOwner(page)
  const shot = shooter(page)
  const step = async (name: string, run: () => Promise<void>) => {
    try { await run(); console.log('ok', name) } catch (error) { console.log('MISS', name, String(error).slice(0, 300)); await shot(`miss-${name}`, ['light']).catch(() => undefined) }
  }
  const form = page.getByRole('dialog')
  const press = async (at: Locator) => { await at.tap(); await page.waitForTimeout(380) }
  const back = () => press(page.getByRole('main').getByRole('button', { name: he.shell.back, exact: true }))
  const give = () => press(page.locator('[data-sketch=give]'))
  await page.goto('/?page=tools')
  await page.getByRole('main').waitFor()
  await page.waitForTimeout(1500)
  await step('index', async () => { await page.getByRole('button', { name: 'הרשאות', exact: true }).waitFor(); await shot('00-index') ; await press(page.getByRole('button', { name: 'הרשאות', exact: true })) })
  await step('list', async () => { await shot('01-list') })
  await step('dated row', async () => { await press(page.getByRole('button', { name: /עידן רז/ })); await shot('02-dated-open'); await press(page.getByRole('button', { name: /עידן רז/ })) })
  // One: my sergeant approves over the weekend.
  await step('weekend', async () => {
    await give(); await shot('10-pick')
    await press(form.getByRole('button', { name: 'סמל', exact: true }).or(form.getByRole('radio', { name: 'סמל', exact: true }))); await press(form.locator('label').filter({ hasText: 'נועם לוי' })); await shot('11-pick-sergeant')
    await press(form.locator('[data-sketch=picked]')); await shot('12-form-empty')
    await press(form.getByRole('radiogroup').locator('label').filter({ hasText: 'מ״מ' })); await shot('13-form-fixed')
    await press(form.getByRole('radio', { name: 'זמני' }).or(form.getByRole('button', { name: 'זמני' })).first()); await shot('14-form-month')
    await press(form.getByRole('gridcell', { name: /14 בנובמבר/ }).first()); await shot('15-form-dated')
    await press(form.getByRole('button', { name: 'לתת', exact: true })); await shot('16-list-after')
  })
  // Two: every squad commander may ask for his men.
  await step('template', async () => {
    await page.waitForTimeout(3000)
    await press(page.getByRole('main').getByRole('button', { name: /^מ״מ/ })); await page.waitForTimeout(2500); await shot('20-template')
    await press(page.getByRole('main').getByRole('button', { name: /^בקשות/ })); await shot('21-template-open')
    await press(page.getByRole('radio', { name: 'עריכה' })); await shot('22-template-changed')
    await press(page.getByRole('button', { name: 'ביטול' })); await press(page.getByRole('main').getByRole('button', { name: /^בקשות/ }))
  })
  // Three: all the platoon commanders at once.
  await step('all of a rank', async () => {
    await give(); await press(form.getByRole('button', { name: 'מ״מ', exact: true }).or(form.getByRole('radio', { name: 'מ״מ', exact: true }))); await press(form.locator('[data-sketch=all]')); await shot('30-pick-all-rank')
    await press(form.locator('[data-sketch=picked]')); await shot('31-form-many')
    await page.keyboard.press('Escape'); await page.waitForTimeout(400); await back()
  })
  await step('default', async () => { await press(page.getByRole('main').getByRole('button', { name: /^חייל/ })); await shot('40-default'); await back() })
  await step('squad', async () => { await press(page.getByRole('main').getByRole('button', { name: /^מ״כ/ })); await shot('41-squad'); await press(page.getByRole('button', { name: 'איתי כהן' })); await shot('42-squad-person', ['light']); await back() })
  await step('new', async () => { await press(page.getByRole('button', { name: 'תבנית חדשה' })); await page.keyboard.type('מפקד תורן'); await shot('50-new') })
  await step('new page', async () => { await press(form.getByRole('button', { name: 'המשך' })); await shot('51-new-page'); await back() })
  await step('from card', async () => {
    await page.evaluate(() => { sessionStorage.setItem('sketch-who', 'עידו אזולאי') }); await page.reload(); await page.getByRole('main').waitFor(); await page.waitForTimeout(1500); await shot('72-from-card')
  })
  await step('narrow', async () => { await page.setViewportSize({ width: 360, height: 740 }); await page.reload(); await page.waitForTimeout(1200); await press(page.getByRole('button', { name: 'הרשאות', exact: true })); await shot('60-narrow-list', ['light']); await give(); await shot('61-narrow-pick', ['light']) })
})

test('card', async ({ page }) => {
  test.setTimeout(420_000)
  await setUpPlatoon(page, { asksOnly: true })
  const shot = shooter(page)
  await page.goto('/?tab=manage').catch(() => undefined)
  await page.waitForTimeout(1000)
  try {
    await page.getByRole('button', { name: he.screens.people, exact: false }).first().tap().catch(() => undefined)
    await page.waitForTimeout(600)
    await page.getByRole('tab', { name: new RegExp(`^${he.screens.people}`) }).tap()
    await page.waitForTimeout(600)
    await page.getByRole('button', { name: /עידו אזולאי/ }).tap()
    await page.waitForTimeout(1200)
  } catch (error) { console.log('MISS card', String(error).slice(0, 400)) }
  await shot('70-card')
  await page.goto('/')
  await openProfile(page).catch(() => undefined)
  await page.keyboard.press('Escape')
  await signOut(page)
  await enterAsSoldier(page, COMMANDER)
  await waitForSettledScreen(page)
  await page.evaluate(() => {
    const pill = document.createElement('div')
    pill.className = 'glass-bar flex items-center gap-sm rounded-full text-body font-bold text-text'
    pill.style.cssText = 'position:fixed;z-index:50;bottom:84px;left:50%;transform:translateX(-50%);height:44px;padding:0 18px'
    pill.innerHTML = '<span>תצוגה מקדימה · מ״מ</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>'
    document.body.append(pill)
  })
  await shot('71-like')
})
