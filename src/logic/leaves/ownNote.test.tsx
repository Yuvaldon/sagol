import { AuthUserId, DEVELOPMENT_ONLY_AUTH_MODES, LeaveId, LeaveNoteId, OrganizationId, SoldierId, type Leave, type LeaveNote } from '@contracts'
import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakePorts, wrapperOf } from '../testing/ports'
import { useMayNote, useOwnNote, useSaveOwnNote } from './ownNote'

// A note to oneself on a declined request (D-534). Sample rows, test data only.
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const COMMANDER = SoldierId.parse(uuid(1))
const OTHER = SoldierId.parse(uuid(2))
const COMPANY = OrganizationId.parse(uuid(900))
const LEAVE = LeaveId.parse(uuid(10))

function setup({ administrator = null }: { readonly administrator?: SoldierId | null } = {}) {
  let stored: LeaveNote | null = null
  const ports = fakePorts({
    session: {
      current: () =>
        Promise.resolve({
          ok: true,
          value: {
            status: 'linked',
            identity: {
              auth_user_id: AuthUserId.parse(uuid(3)),
              provider: DEVELOPMENT_ONLY_AUTH_MODES[0],
              email: 'commander@example.test',
              email_verified: true,
              display_name: null,
            },
            soldier_id: COMMANDER,
            organization_id: COMPANY,
            ...(administrator === null ? {} : { administrator_id: administrator }),
          },
        }),
      can: () => Promise.resolve({ ok: true, value: [] }),
    },
    repositories: { leave_notes: { mine: () => Promise.resolve({ ok: true, value: stored }) } },
    commands: {
      leave_notes: {
        save: ({ leave_id, body }: { readonly leave_id: LeaveId; readonly body: string }) => {
          stored =
            body === ''
              ? null
              : { id: LeaveNoteId.parse(uuid(20)), organization_id: COMPANY, leave_id, author_id: COMMANDER, body, updated_at: '2026-11-08T10:00:00.000Z' }
          return Promise.resolve({ ok: true, value: stored })
        },
      },
    },
  })
  return wrapperOf(ports)
}

const declinedBy = (reviewed_by: SoldierId, status: Leave['status'] = 'rejected') => ({ status, reviewed_by })

describe('a note to oneself on a declined request', () => {
  it('is offered to who declined it, while it stands declined', async () => {
    const { result } = renderHook(() => useMayNote(), { wrapper: setup() })
    await waitFor(() => expect(result.current(declinedBy(COMMANDER))).toBe(true))
    expect(result.current(declinedBy(OTHER))).toBe(false)
    expect(result.current(declinedBy(COMMANDER, 'approved'))).toBe(false)
  })

  it('is not offered to an administrator who looks at the app as the one who declined', async () => {
    const { result } = renderHook(() => useMayNote(), { wrapper: setup({ administrator: OTHER }) })
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(result.current(declinedBy(COMMANDER))).toBe(false)
  })

  it('shows what was written once it is kept, and nothing once it is emptied', async () => {
    const { result } = renderHook(() => ({ note: useOwnNote(LEAVE), save: useSaveOwnNote() }), { wrapper: setup() })
    await waitFor(() => expect(result.current.note).toEqual({ status: 'ready', value: '' }))
    await act(async () => {
      await result.current.save.run({ leave_id: LEAVE, body: 'Ask again' })
    })
    await waitFor(() => expect(result.current.note).toEqual({ status: 'ready', value: 'Ask again' }))
    await act(async () => {
      await result.current.save.run({ leave_id: LEAVE, body: '' })
    })
    await waitFor(() => expect(result.current.note).toEqual({ status: 'ready', value: '' }))
  })
})
