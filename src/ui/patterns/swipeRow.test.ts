import { SWIPE_ROW } from '@config'
import { describe, expect, it, vi } from 'vitest'
import { axisOf, createOpenRowStore, offsetOf, settle, travelOf } from './swipeRow'

// The swipe row's state (D-498): the axis a finger takes, how far the row's edge follows it, where it settles, and the
// one open row of the app. Sample values, tests only.

const OPEN = 112
const ONE = 56
const LOCK = SWIPE_ROW.lockPx
const SLOP = SWIPE_ROW.slopPx

describe('the axis of a press', () => {
  it('waits until the finger has moved past the slop', () => {
    expect(axisOf(SLOP, 0, SLOP)).toBe('undecided')
    expect(axisOf(0, SLOP, SLOP)).toBe('undecided')
  })

  it('drags only while the finger moves more sideways than up or down', () => {
    expect(axisOf(SLOP + 1, 0, SLOP)).toBe('sideways')
    expect(axisOf(-(SLOP + 4), SLOP, SLOP)).toBe('sideways')
    expect(axisOf(SLOP + 1, SLOP + 1, SLOP)).toBe('vertical')
    expect(axisOf(2, -(SLOP + 1), SLOP)).toBe('vertical')
  })
})

describe('the row edge', () => {
  it('follows the finger toward the inline end: left when the screen reads from the right', () => {
    expect(travelOf(300, 260, 'rtl')).toBe(40)
    expect(travelOf(300, 340, 'rtl')).toBe(-40)
    expect(travelOf(300, 340, 'ltr')).toBe(40)
  })

  it('uncovers no less than none and no more than every square', () => {
    expect(offsetOf(0, 58, OPEN)).toBe(58)
    expect(offsetOf(0, -20, OPEN)).toBe(0)
    expect(offsetOf(0, 400, OPEN)).toBe(OPEN)
    expect(offsetOf(OPEN, -30, OPEN)).toBe(OPEN - 30)
  })
})

describe('where a row settles', () => {
  it('locks open past the lock, and springs back before it', () => {
    expect(settle(0, LOCK, OPEN, LOCK)).toBe('open')
    expect(settle(0, LOCK - 1, OPEN, LOCK)).toBe('closed')
    expect(settle(0, 0, OPEN, LOCK)).toBe('closed')
  })

  it('closes an open row brought back past the lock, and keeps it open otherwise', () => {
    expect(settle(OPEN, OPEN - LOCK, OPEN, LOCK)).toBe('closed')
    expect(settle(OPEN, OPEN - LOCK + 1, OPEN, LOCK)).toBe('open')
    expect(settle(OPEN, OPEN, OPEN, LOCK)).toBe('open')
  })

  it('opens a row of one square by the same lock', () => {
    expect(settle(0, LOCK, ONE, LOCK)).toBe('open')
    expect(settle(ONE, ONE - LOCK, ONE, LOCK)).toBe('closed')
  })

  it('never opens a row with no squares', () => {
    expect(settle(0, 0, 0, LOCK)).toBe('closed')
  })
})

describe('the open row', () => {
  it('is one row at a time: opening another closes the first', () => {
    const store = createOpenRowStore()
    store.open('a', 'swipe')
    expect(store.openedBy('a')).toBe('swipe')
    store.open('b', 'focus')
    expect(store.openedBy('a')).toBeNull()
    expect(store.openedBy('b')).toBe('focus')
  })

  it('closes only the row that is open, and tells each listener once per change', () => {
    const store = createOpenRowStore()
    const listener = vi.fn()
    const stop = store.subscribe(listener)
    store.open('a', 'hover')
    store.open('a', 'hover')
    expect(listener).toHaveBeenCalledTimes(1)
    store.close('b')
    expect(store.openedBy('a')).toBe('hover')
    expect(listener).toHaveBeenCalledTimes(1)
    store.close('a')
    expect(store.openedBy('a')).toBeNull()
    expect(listener).toHaveBeenCalledTimes(2)
    stop()
    store.open('a', 'swipe')
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
