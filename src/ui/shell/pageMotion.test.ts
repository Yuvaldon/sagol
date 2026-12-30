import { LeaveId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { motionBetween } from './pageMotion'

// How a page comes into sight (D-525). Test data only.

const REQUEST = LeaveId.parse('00000000-0000-4000-8000-000000000010')
const today = { tab: 'today', page: null, request: null } as const
const notices = { tab: 'today', page: 'notifications', request: null } as const
const led = { tab: 'me', page: 'my_requests', request: REQUEST } as const

describe('the motion of a page (D-525)', () => {
  it('comes in over its destination, and goes back to it', () => {
    expect(motionBetween(today, notices)).toBe('in')
    expect(motionBetween(notices, today)).toBe('back')
    expect(motionBetween({ tab: 'manage', page: 'soldiers', request: null }, { tab: 'manage', page: 'add_soldiers', request: null })).toBe('in')
  })

  it('comes in from a notification, though it lives in another destination', () => {
    expect(motionBetween(notices, led)).toBe('in')
    expect(motionBetween(led, notices)).toBe('back')
  })

  it('has none between destinations', () => {
    expect(motionBetween(today, { tab: 'me', page: null, request: null })).toBeNull()
    expect(motionBetween(notices, { tab: 'me', page: null, request: null })).toBeNull()
  })
})
