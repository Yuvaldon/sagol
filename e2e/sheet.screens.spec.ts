import { expect, test, type Page } from '@playwright/test'
import { dictionary as he } from '../src/i18n/he/dictionary.ts'
import { setUpPlatoon } from './support/platoon.ts'
import { stubPush } from './support/push.ts'
import { capsule, expectNoAxeViolations, waitForSettledScreen } from './support/workspace.ts'
test.use({ actionTimeout: 8_000 })
const S = he.companySheet
/** Writes the link's state as a run of the server would, in the browser's own store. */
async function seed(page: Page, mode: 'read' | 'equal' | 'trouble' | 'refused') {
  await page.evaluate(async (mode) => {
    const db = await new Promise<IDBDatabase>((done, fail) => { const r = indexedDB.open('sagol'); r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error) })
    const all = (table: string) => new Promise<any[]>((done, fail) => { const r = db.transaction(table).objectStore(table).getAll(); r.onsuccess = () => done(r.result); r.onerror = () => fail(r.error) })
    const put = (table: string, rows: any[]) => new Promise<void>((done, fail) => { const t = db.transaction(table, 'readwrite'); for (const row of rows) t.objectStore(table).put(row); t.oncomplete = () => done(); t.onerror = () => fail(t.error) })
    const [link] = await all('sheet_links')
    const soldiers = (await all('soldiers')).sort((a, b) => (a.first_name < b.first_name ? -1 : 1))
    const nameOf = (s: any) => `${s.first_name} ${s.last_name}`
    const now = new Date().toISOString()
    const [a, b, c, d, e, f, g] = soldiers.map((s) => s.id)
    const people = (await all('sheet_people')).map((p) => p.soldier_id)
    if (people.length === 0) await put('sheet_people', soldiers.slice(0, 16).map((s, i) => ({ id: crypto.randomUUID(), organization_id: link.organization_id, soldier_id: s.id, sheet_name: i === 6 ? null : i === 5 ? `${nameOf(s)} (ב)` : nameOf(s), is_marked: mode !== 'read', is_overruled: false })))
    const days = (from: string, to: string) => ({ start_date: from, end_date: to })
    const steps = soldiers.slice(0, 5).flatMap((s, i) => [
      { kind: 'adopt', soldier_id: s.id, ...days('2026-11-08', '2026-11-13') },
      ...(i % 2 === 0 ? [{ kind: 'adopt_days', soldier_id: s.id, ...days('2026-11-14', '2026-11-15'), from: days('2026-11-14', '2026-11-14') }] : []),
      { kind: 'add', soldier_id: s.id, ...days('2026-11-22', '2026-11-27') },
      { kind: 'mark', soldier_id: s.id },
    ])
    const leave = '00000000-0000-4000-8000-000000000001'
    const differences = [
      { kind: 'row', soldier_id: a, leave_id: leave, ...days('2026-11-08', '2026-11-13'), found: { name: nameOf(soldiers[0]), ...days('2026-11-08', '2026-11-11'), status: 'approved' } },
      { kind: 'row', soldier_id: b, leave_id: leave, ...days('2026-11-22', '2026-11-27'), found: null },
      { kind: 'days', soldier_id: b, ...days('2026-11-14', '2026-11-14'), away: false },
      { kind: 'unmarked', soldier_id: c },
      { kind: 'not_called_up', soldier_id: d },
      { kind: 'lost_row', found: { name: 'מישהו ממחלקה אחרת', ...days('2026-11-20', '2026-11-21'), status: 'approved' } },
    ]
    const names = [...soldiers.slice(0, 16).map((s, i) => (i === 5 ? `${nameOf(s)} (ב)` : nameOf(s))), 'גיא בן חיים', 'משה ישראלי', 'עידן רז', 'שי אדרי']
    void e; void f; void g
    await put('sheet_links', [{ ...link, names, checked_at: now, equal_at: mode === 'equal' ? now : null, changed_at: now, leased_until: null, asked_at: null,
      failure: mode === 'refused' ? 'refused' : null, failing_since: mode === 'refused' ? now : null,
      is_active: mode !== 'read', started_at: mode === 'read' ? null : now, steps: mode === 'read' ? steps : [], differences: mode === 'trouble' ? differences : [] }])
    if (mode === 'equal') {
      const rest = soldiers.slice(16).map((s) => ({ id: crypto.randomUUID(), organization_id: link.organization_id, soldier_id: s.id, sheet_name: null, is_marked: false, is_overruled: false }))
      const have = new Set((await all('sheet_people')).map((p) => p.soldier_id))
      await put('sheet_people', rest.filter((p) => !have.has(p.soldier_id)))
    }
    db.close()
  }, mode)
  await page.reload()
}
test('sheet', async ({ page }) => {
  test.setTimeout(300_000)
  await stubPush(page)
  await setUpPlatoon(page)
  const shot = async (name: string, fullPage = false) => { await waitForSettledScreen(page); await page.waitForTimeout(600); await page.screenshot({ path: `shots/${name}.png`, fullPage }); try { await expectNoAxeViolations(page); console.log('ok', name) } catch (error) { console.log('MISS axe', name, String(error).slice(0, 900)) } }
  const both = async (name: string) => { await shot(`${name}-light`); await page.emulateMedia({ colorScheme: 'dark' }); await shot(`${name}-dark`); await page.emulateMedia({ colorScheme: 'light' }) }
  const index = async () => { await page.goto('/?page=tools'); await expect(page.getByRole('button', { name: S.title })).toBeVisible(); await waitForSettledScreen(page) }
  await page.goto('/'); await capsule(page).waitFor(); await waitForSettledScreen(page)
  const no = page.getByRole('button', { name: he.notifications.invitation.no }); if (await no.count() > 0) await no.first().tap()
  await index(); await shot('01-index-unlinked')
  await page.getByRole('button', { name: S.title }).tap(); await expect(page.getByRole('heading', { name: S.title })).toBeVisible(); await shot('02-unlinked')
  await page.getByRole('button', { name: S.link }).tap(); await expect(page.getByText(S.health.checking)).toBeVisible(); await shot('03-checking')
  await seed(page, 'read'); await expect(page.getByText(S.health.paused)).toBeVisible(); await both('04-before-start')
  const rows = page.getByRole('list', { name: S.soldiers }).getByRole('listitem')
  await rows.nth(2).getByRole('button').first().tap(); await both('05-row-open')
  await rows.nth(0).getByRole('button').first().tap(); await shot('06-unmatched-open')
  await rows.nth(0).getByRole('button', { name: S.match }).tap(); await shot('07-picker'); await page.keyboard.press('Escape')
  await page.locator('label').filter({ has: page.getByRole('switch', { name: S.title }) }).tap(); await shot('08-start')
  await page.getByRole('button', { name: S.start, exact: true }).tap(); await expect(page.getByRole('switch', { name: S.title })).toBeChecked(); await shot('09-started')
  await seed(page, 'equal'); await both('10-equal')
  await index(); await both('11-index-equal')
  await seed(page, 'trouble'); await both('12-index-trouble')
  await page.getByRole('button', { name: S.title }).tap(); await both('13-trouble')
  await rows.nth(1).getByRole('button').first().tap(); await both('14-trouble-open')
  await page.getByRole('button', { name: S.overrule }).tap(); await shot('15-overruled')
  await seed(page, 'refused'); await shot('16-refused')
})
