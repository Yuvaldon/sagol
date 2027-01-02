import { describe, expect, it } from 'vitest'
import { AnnouncementId, OrganizationId, type Announcement } from '@contracts'
import { S, uuid } from '../testing'
import { isAddressedTo, readersOf, unreadAnnouncements } from '.'

const id = (n: number) => AnnouncementId.parse(uuid(700 + n))
const message = (n: number, overrides: Partial<Announcement> = {}): Announcement => ({
  id: id(n),
  organization_id: OrganizationId.parse(uuid(900)),
  author_id: S.cc,
  soldier_id: null,
  soldier_ids: null,
  body: 'x',
  created_at: `2026-11-0${String(n)}T08:00:00Z`,
  archived_at: null,
  ...overrides,
})
const waiting = (announcements: readonly Announcement[], reads: readonly AnnouncementId[] = [], joined: string | null = null) =>
  unreadAnnouncements(announcements, {
    soldierId: S.f11,
    joined,
    reads: reads.map((announcement_id) => ({ announcement_id, soldier_id: S.f11 })),
  }).map((one) => one.id)

describe('a message to the people (D-576)', () => {
  it('comes to everyone, or to the one it names, and never to who sent it', () => {
    expect(isAddressedTo(message(1), S.f11)).toBe(true)
    expect(isAddressedTo(message(1, { soldier_id: S.f11 }), S.f11)).toBe(true)
    expect(isAddressedTo(message(1, { soldier_id: S.f12 }), S.f11)).toBe(false)
    expect(isAddressedTo(message(1), S.cc)).toBe(false)
  })

  it('comes to several it names, and to nobody else, also who joined after it (D-585)', () => {
    const several = message(1, { soldier_ids: [S.f11, S.f12] })
    expect(isAddressedTo(several, S.f11)).toBe(true)
    expect(isAddressedTo(several, S.f21)).toBe(false)
    expect(isAddressedTo(message(1, { soldier_ids: [S.cc, S.f11] }), S.cc)).toBe(false)
    expect(waiting([several], [], '2026-11-02T00:00:00Z')).toEqual([id(1)])
  })

  it('waits until it was read or taken back, the oldest first', () => {
    const all = [message(3), message(1), message(2, { archived_at: '2026-11-03T08:00:00Z' })]
    expect(waiting(all)).toEqual([id(1), id(3)])
    expect(waiting(all, [id(1)])).toEqual([id(3)])
    expect(unreadAnnouncements([message(1)], { soldierId: S.f11, joined: null, reads: [{ announcement_id: id(1), soldier_id: S.f12 }] })).toHaveLength(1)
  })

  it('leaves out what everyone was told before they joined, and keeps what was written to them', () => {
    const joined = '2026-11-02T00:00:00Z'
    expect(waiting([message(1), message(2)], [], joined)).toEqual([id(2)])
    expect(waiting([message(1, { soldier_id: S.f11 })], [], joined)).toEqual([id(1)])
  })

  it('is for who can enter the app, its sender and who joined later left out', () => {
    const joined = new Map([
      [S.cc, '2026-10-01T00:00:00Z'],
      [S.f11, '2026-10-01T00:00:00Z'],
      [S.f12, '2026-11-09T00:00:00Z'],
    ])
    expect(readersOf(message(1), joined)).toEqual([S.f11])
    expect(readersOf(message(1, { soldier_id: S.f12 }), joined)).toEqual([S.f12])
  })
})
