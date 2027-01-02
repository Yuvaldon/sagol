import { SheetLinkId, SheetOverview, SoldierId, type Session, type SheetLink, type Soldier } from '@contracts'
import { dictionary as he } from '@i18n'
import { LogicProvider, type LogicPorts } from '@logic'
import { RouterProvider, createMemoryHistory, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CompanySheetPage } from './CompanySheetPage'

// The page of the sync to the company's sheet (D-600): what a person sees and presses, over commands that only listen. Test data
// only (iron rule 4).

const words = he.companySheet
const AT = '2026-11-08T10:00:00.000Z'
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ORGANIZATION = uuid(3)
const [DAN, NOA] = [SoldierId.parse(uuid(1)), SoldierId.parse(uuid(2))]
const soldier = (id: SoldierId, first_name: string) => ({ id, first_name, last_name: 'לוי', archived_at: null }) as unknown as Soldier

function overviewOf(link: Partial<SheetLink> | null, unmatched: SoldierId[] = []): SheetOverview {
  return SheetOverview.parse({
    link:
      link === null
        ? null
        : {
            id: SheetLinkId.parse(uuid(9)), organization_id: ORGANIZATION, sheet_id: 'sheet', is_active: true, started_at: AT, names: ['דן לוי', 'נועה לוי', 'גיל בר'], steps: [], differences: [],
            failure: null, failing_since: null, checked_at: AT, equal_at: AT, asked_at: null, leased_until: null, created_at: AT, created_by: DAN, changed_at: AT, changed_by: DAN, ...link,
          },
    people: [DAN, NOA].filter((id) => !unmatched.includes(id)).map((id, n) => ({ id: uuid(20 + n), organization_id: ORGANIZATION, soldier_id: id, sheet_name: id === DAN ? 'דן לוי' : 'נועה לוי', is_marked: true, is_overruled: false })),
    unmatched,
    read_at: AT,
  })
}

function show(overview: SheetOverview) {
  const command = () => vi.fn(() => Promise.resolve({ ok: true, value: null }))
  const sheet = { link: command(), setActive: command(), match: command(), overrule: command() }
  const quiet = { subscribe: () => () => undefined }
  const none = () => Promise.resolve({ ok: false, error: { code: 'unavailable' } })
  const answer = (value: unknown) => () => Promise.resolve({ ok: true, value })
  const signedOut: Session = { status: 'signed_out' }
  const repositories: Record<string, object> = {
    organizations: { current: answer({ timezone: 'Asia/Jerusalem' }) },
    soldiers: { list: answer([soldier(DAN, 'דן'), soldier(NOA, 'נועה')]) },
    sheet: { overview: answer(overview) },
  }
  const ports = {
    auth: { mode: 'google', current: () => null, ...quiet },
    data: {
      changes: quiet,
      session: { ...quiet, current: answer(signedOut), can: none },
      repositories: new Proxy(repositories, { get: (own, name) => own[String(name)] ?? new Proxy({}, { get: () => none }) }),
      commands: { sheet },
    },
    time: { now: () => AT },
    push: { installed: () => Promise.resolve(null), ...quiet },
    hidden: [],
  } as unknown as LogicPorts
  const root = createRootRoute()
  const index = createRoute({ getParentRoute: () => root, path: '/', component: CompanySheetPage })
  const router = createRouter({ routeTree: root.addChildren([index]), history: createMemoryHistory({ initialEntries: ['/'] }) })
  render(
    <LogicProvider ports={ports}>
      <RouterProvider router={router} />
    </LogicProvider>,
  )
  return sheet
}

const toggle = () => screen.findByRole<HTMLInputElement>('switch', { name: words.title })

describe('the page of the sync (D-600)', () => {
  it('asks to read the sheet first, and nothing else', async () => {
    const sheet = show(overviewOf(null))
    fireEvent.click(await screen.findByRole('button', { name: words.link }))
    await waitFor(() => {
      expect(sheet.link).toHaveBeenCalledOnce()
    })
    expect(screen.queryByRole('switch')).toBeNull()
  })

  it('says how many changes wait before it writes the first time, and starts only on the answer', async () => {
    const sheet = show(overviewOf({ is_active: false, started_at: null, steps: [{ kind: 'add', soldier_id: DAN, start_date: '2026-11-12', end_date: '2026-11-13' }, { kind: 'mark', soldier_id: DAN }] }))
    fireEvent.click(await toggle())
    const dialog = await screen.findByRole('dialog', { name: words.startTitle })
    expect(within(dialog).getByText(new RegExp(`^2 ${words.changes}`))).toBeTruthy()
    expect(sheet.setActive).not.toHaveBeenCalled()
    fireEvent.click(within(dialog).getByRole('button', { name: words.start }))
    await waitFor(() => {
      expect(sheet.setActive).toHaveBeenCalledWith({ is_active: true }, expect.anything())
    })
  })

  it('says it is equal with the time in words beside the sign, and pauses in one press', async () => {
    const sheet = show(overviewOf({}))
    const press = await toggle()
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(`${words.health.equal} 12:00`)
    })
    fireEvent.click(press)
    await waitFor(() => {
      expect(sheet.setActive).toHaveBeenCalledWith({ is_active: false }, expect.anything())
    })
  })

  it('opens what was changed by hand in its row, and writes over it on a press', async () => {
    const sheet = show(overviewOf({ differences: [{ kind: 'unmarked', soldier_id: NOA }] }))
    const rows = within(await screen.findByRole('list', { name: words.soldiers })).getAllByRole('listitem')
    const first = rows[0]
    if (first === undefined) throw new Error('no rows')
    expect(first.textContent).toContain(words.differs)
    fireEvent.click(within(first).getByRole('button'))
    expect(within(first).getByText(words.note.unmarked)).toBeTruthy()
    fireEvent.click(within(first).getByRole('button', { name: words.overrule }))
    await waitFor(() => {
      expect(sheet.overrule).toHaveBeenCalledWith({ soldier_id: NOA }, expect.anything())
    })
  })

  it('gives who was not found a free name of the sheet, or says they are nobody there', async () => {
    const sheet = show(overviewOf({}, [NOA]))
    const rows = within(await screen.findByRole('list', { name: words.soldiers })).getAllByRole('listitem')
    const first = rows[0]
    if (first === undefined) throw new Error('no rows')
    fireEvent.click(within(first).getByRole('button'))
    fireEvent.click(within(first).getByRole('button', { name: words.match }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).queryByRole('button', { name: 'דן לוי' })).toBeNull()
    fireEvent.click(within(dialog).getByRole('button', { name: 'גיל בר' }))
    await waitFor(() => {
      expect(sheet.match).toHaveBeenCalledWith({ soldier_id: NOA, sheet_name: 'גיל בר' }, expect.anything())
    })
  })
})
