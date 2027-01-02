import { test, type Locator, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { NOW } from './support/leaves.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { enterAsOwner, waitForSettledScreen } from './support/workspace.ts'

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
  const main = page.getByRole('main')
  const person = (name: string) => main.getByRole('button', { name: new RegExp(`^${name}`) })
  const tab = (name: string) => press(page.getByRole('tab', { name, exact: true }))
  await step('list', async () => { await shot('01-list') })
  await step('both', async () => { await press(person('עידן רז')); await shot('02-both'); await press(person('עידן רז')) })
  await step('one', async () => { await press(person('איתי כהן')); await shot('03-one'); await page.getByRole('switch').first().click({ force: true }); await page.waitForTimeout(400); await shot('04-off'); await press(person('איתי כהן')); await shot('05-list-off') })
  await step('search', async () => { await press(page.getByRole('button', { name: he.manage.people.search })); await page.keyboard.type('דהן'); await shot('06-search'); await press(person('יואב דהן')); await shot('07-default-person', ['light']); await press(person('יואב דהן')); await press(page.getByRole('button', { name: he.manage.people.search })) })
  await step('weekend', async () => {
    await give(); await shot('10-pick')
    await press(form.getByRole('button', { name: 'סמל', exact: true }).or(form.getByRole('radio', { name: 'סמל', exact: true }))); await press(form.locator('label').filter({ hasText: 'נועם לוי' })); await shot('11-pick-sergeant')
    await press(form.locator('[data-sketch=picked]')); await press(form.getByRole('radiogroup').locator('label').filter({ hasText: 'מ״מ' })); await shot('13-form-fixed')
    await press(form.getByRole('radio', { name: 'זמני' }).or(form.getByRole('button', { name: 'זמני' })).first()); await shot('14-form-month')
    await press(form.getByRole('gridcell', { name: /14 בנובמבר/ }).first()); await shot('15-form-dated')
    await press(form.getByRole('button', { name: 'לתת', exact: true })); await page.waitForTimeout(3500); await shot('16-list-after')
  })
  await step('all of a rank', async () => {
    await give(); await press(form.getByRole('button', { name: 'מ״מ', exact: true }).or(form.getByRole('radio', { name: 'מ״מ', exact: true }))); await press(form.locator('[data-sketch=all]')); await shot('30-pick-all-rank')
    await press(form.locator('[data-sketch=picked]')); await press(form.getByRole('radiogroup').locator('label').filter({ hasText: 'מ״מ' })); await shot('31-form-many')
    await page.keyboard.press('Escape'); await page.waitForTimeout(400)
  })
  await step('templates', async () => { await tab('תבניות'); await shot('20-templates') })
  await step('template', async () => {
    await press(main.getByRole('button', { name: /^מ״מ/ })); await page.waitForTimeout(600); await shot('21-template')
    await press(main.getByRole('button', { name: /^בקשות/ })); await shot('22-template-open')
    await press(page.getByRole('radio', { name: 'עריכה' })); await shot('23-template-changed')
    await press(page.getByRole('button', { name: 'ביטול' }))
  })
  await step('its people', async () => { await press(page.locator('[data-sketch=people]')); await shot('24-its-people') })
  await step('default', async () => { await tab('תבניות'); await press(main.getByRole('button', { name: /^חייל/ })); await shot('40-default'); await back() })
  await step('new', async () => { await give(); await page.keyboard.type('מפקד תורן'); await shot('50-new') })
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
})
