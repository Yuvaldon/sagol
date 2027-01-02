import { type PermissionCheck, type Result } from '@contracts'
import { dictionary as he } from '@i18n'
import { LogicProvider, type LogicPorts, type PushAvailability } from '@logic'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { NotificationSettings } from './NotificationSettings'

// The notifications card of "אני" (D-356): hidden where the browser cannot push, the device switch with the
// browser's answer, and how what waits is told only while this device is on. Test data only.

const inbox = vi.hoisted(() => ({ approves: false }))
vi.mock('../inboxAccess', () => ({ useInboxAccess: () => inbox.approves }))

const NO_STORE = { read: () => null, write: () => undefined }

function portsWith(availability: PushAvailability) {
  const quiet = { subscribe: () => () => undefined }
  return {
    data: {
      session: {
        ...quiet,
        current: () => Promise.resolve({ ok: true, value: { status: 'signed_out' } }),
        can: (checks: readonly PermissionCheck[]) => Promise.resolve<Result<boolean[]>>({ ok: true, value: checks.map(() => false) }),
      },
      repositories: {
        soldiers: { list: () => Promise.resolve({ ok: true, value: [] }) },
        soldier_preferences: { mine: () => Promise.resolve({ ok: true, value: null }) },
      },
      commands: { accounts: {}, notifications: {} },
      changes: quiet,
    },
    auth: {},
    device: { local: NO_STORE, session: NO_STORE },
    push: { ...quiet, current: () => availability, enable: vi.fn(), disable: vi.fn() },
  } as unknown as LogicPorts
}

function renderMenu(availability: PushAvailability, onIosInstall = vi.fn(), approves = false) {
  inbox.approves = approves
  render(
    <LogicProvider ports={portsWith(availability)}>
      <NotificationSettings onIosInstall={onIosInstall} />
    </LogicProvider>,
  )
}

describe('the notifications group (D-356)', () => {
  it('does not exist where the browser cannot push (D-076)', () => {
    renderMenu('unsupported')
    expect(screen.queryByText(he.notifications.group)).toBeNull()
  })

  it('is one switch for the phone, with no choice of kinds (D-589)', () => {
    renderMenu('on')
    expect(screen.getByRole<HTMLInputElement>('switch', { name: he.notifications.group }).checked).toBe(true)
    expect(screen.getAllByRole('switch')).toHaveLength(1)
    // Only an approver is offered how what waits for them is told.
    expect(screen.queryByRole('radiogroup')).toBeNull()
  })

  it('offers an approver every one or dynamic, in the words of each, and no "off"', async () => {
    renderMenu('on', vi.fn(), true)
    const pace = await screen.findByRole('radiogroup', { name: he.notifications.kindAwaitingMe })
    expect(within(pace).getAllByRole('radio')).toHaveLength(2)
    expect(within(pace).getByRole('radio', { name: he.notifications.awaitingDynamic }).getAttribute('aria-checked')).toBe('true')
    expect(screen.getByText(new RegExp(he.notifications.dynamicSoon))).toBeTruthy()
  })

  it('offers nothing more while the device is off', () => {
    renderMenu('off', vi.fn(), true)
    expect(screen.getByRole<HTMLInputElement>('switch', { name: he.notifications.group }).checked).toBe(false)
    expect(screen.queryByRole('radiogroup')).toBeNull()
  })

  it('turns the switch off with a hint when the browser refused', () => {
    renderMenu('denied')
    const device = screen.getByRole<HTMLInputElement>('switch', { name: he.notifications.group })
    expect(device.disabled).toBe(true)
    expect(screen.getByText(he.notifications.denied)).toBeTruthy()
  })

  it('points iOS at installing the app', () => {
    const onIosInstall = vi.fn()
    renderMenu('ios_install', onIosInstall)
    screen.getByRole('button', { name: he.notifications.iosInstall }).click()
    expect(onIosInstall).toHaveBeenCalledOnce()
  })
})
