import { SWIPE_ROW } from '@config'
import { describe, expect, it, vi } from 'vitest'
import { atScreenEdge, axisOf, createOpenRowStore, offsetOf, settle, travelOf } from './swipeRow'

// The swipe row's state (D-498): the axis a finger takes, how far the row's edge follows it, where it settles, and the
// one open row of the app. Sample values, tests only.

const OPEN = 102
const ONE = 52
const LOCK = OPEN * SWIPE_ROW.openShare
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
  it('goes where the finger pushes it: right when the screen reads from the right, whose rows end on the left (D-516)', () => {
    expect(travelOf(260, 300, 'rtl')).toBe(40)
    expect(travelOf(300, 260, 'rtl')).toBe(-40)
    expect(travelOf(300, 260, 'ltr')).toBe(40)
  })

  it('leaves the sides of the screen to the phone', () => {
    expect([10, 23, 24, 200, 336, 337, 350].map((x) => atScreenEdge(x, 360, 24))).toEqual([true, true, false, false, false, true, true])
  })

  it('uncovers no less than none and no more than every square', () => {
    expect(offsetOf(0, 58, OPEN)).toBe(58)
    expect(offsetOf(0, -20, OPEN)).toBe(0)
    expect(offsetOf(0, 400, OPEN)).toBe(OPEN)
    expect(offsetOf(OPEN, -30, OPEN)).toBe(OPEN - 30)
  })

  it('gives a little past every square when it has give, never as much as the finger went (D-500)', () => {
    const past = offsetOf(0, 200, OPEN, 0.55)
    expect(past).toBeGreaterThan(OPEN)
    expect(past).toBeLessThan(200)
    expect(offsetOf(0, -20, OPEN, 0.55)).toBe(0)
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

  it('opens a row of one circle past half of its own room', () => {
    const half = ONE * SWIPE_ROW.openShare
    expect(settle(0, half, ONE, half)).toBe('open')
    expect(settle(0, half - 1, ONE, half)).toBe('closed')
    expect(settle(ONE, ONE - half, ONE, half)).toBe('closed')
  })

  it('never opens a row with no circles', () => {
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

describe('a flick of the row (D-500)', () => {
  const release = (velocity: number) => ({ velocity, flingPxPerMs: 0.5, projectionMs: 180 })

  it('opens a closed row on a fast flick shorter than the lock, and closes an open one the same way', () => {
    expect(settle(0, 12, OPEN, LOCK, release(0.5))).toBe('open')
    expect(settle(OPEN, OPEN - 10, OPEN, LOCK, release(-0.6))).toBe('closed')
  })

  it('lets a quick short drag coast past the lock', () => {
    expect(settle(0, 30, OPEN, LOCK, release(0.25))).toBe('open')
    expect(settle(0, 30, OPEN, LOCK, release(0))).toBe('closed')
  })

  it('goes the way of the flick, not of where it was let go', () => {
    expect(settle(0, 80, OPEN, LOCK, release(-1))).toBe('closed')
    expect(settle(OPEN, OPEN - 50, OPEN, LOCK, release(0.3))).toBe('open')
  })
})
