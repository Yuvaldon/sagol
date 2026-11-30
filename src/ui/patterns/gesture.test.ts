import { GESTURE } from '@config'
import { describe, expect, it } from 'vitest'
import { claimOf, createVelocityTracker, rubberBand, snapIndex } from './gesture'

// The math of a finger on a drawer or a row (D-500): its speed at the release, the give past a limit, the stop a
// release lands on, and who takes a finger that starts on a drawer's content. Sample values, tests only.

const OPTIONS = { projectionMs: GESTURE.projectionMs, flingPxPerMs: GESTURE.flingPxPerMs }
const SLOP = GESTURE.slopPx
const AT_TOP = { belowTop: false, aboveEnd: true }
const SCROLLED = { belowTop: true, aboveEnd: true }
const STILL = { belowTop: false, aboveEnd: false }

describe('the speed of a release', () => {
  it('is zero before the finger has moved', () => {
    const tracker = createVelocityTracker(GESTURE.velocityWindowMs)
    expect(tracker.velocity()).toBe(0)
    tracker.add(0, 100)
    expect(tracker.velocity()).toBe(0)
  })

  it('measures the last moves only, so a pause before the release is a slow release', () => {
    const tracker = createVelocityTracker(100)
    tracker.add(0, 0)
    tracker.add(16, 32)
    tracker.add(32, 64)
    expect(tracker.velocity()).toBe(2)
    tracker.add(400, 64)
    tracker.add(416, 66)
    expect(tracker.velocity()).toBeLessThan(0.2)
  })

  it('is signed by direction and forgets on reset', () => {
    const tracker = createVelocityTracker(100)
    tracker.add(0, 100)
    tracker.add(20, 60)
    expect(tracker.velocity()).toBe(-2)
    tracker.reset()
    expect(tracker.velocity()).toBe(0)
  })
})

describe('the give past a limit', () => {
  it('gives nothing before the limit and less than the pull past it', () => {
    expect(rubberBand(0, 800, GESTURE.rubberBand)).toBe(0)
    expect(rubberBand(-20, 800, GESTURE.rubberBand)).toBe(0)
    const near = rubberBand(40, 800, GESTURE.rubberBand)
    const far = rubberBand(400, 800, GESTURE.rubberBand)
    expect(near).toBeGreaterThan(0)
    expect(near).toBeLessThan(40)
    expect(far - near).toBeLessThan(360)
    expect(rubberBand(1_000_000, 800, GESTURE.rubberBand)).toBeLessThan(800)
  })
})

describe('the stop a release lands on', () => {
  // Closed, half and full heights of a drawer.
  const STOPS = [0, 400, 760]

  it('lands on the nearest stop to where a slow release coasts', () => {
    expect(snapIndex(STOPS, 380, 0, OPTIONS)).toBe(1)
    expect(snapIndex(STOPS, 600, 0, OPTIONS)).toBe(2)
    expect(snapIndex(STOPS, 150, 0, OPTIONS)).toBe(0)
    // A slow release toward closed coasts past the middle.
    expect(snapIndex(STOPS, 230, -0.3, OPTIONS)).toBe(0)
  })

  it('goes on to the next stop on a fling, however short the drag', () => {
    expect(snapIndex(STOPS, 395, -GESTURE.flingPxPerMs, OPTIONS)).toBe(0)
    expect(snapIndex(STOPS, 405, GESTURE.flingPxPerMs, OPTIONS)).toBe(2)
    expect(snapIndex(STOPS, 740, -1.5, OPTIONS)).toBe(1)
    expect(snapIndex(STOPS, 790, 2, OPTIONS)).toBe(2)
    expect(snapIndex(STOPS, -10, -2, OPTIONS)).toBe(0)
  })

  it('picks among stops at the same place by the direction, whatever the speed (a short drawer is as tall at both)', () => {
    const SHORT = [0, 467, 467]
    // A slow push up past the top and a fast one name the same stop: the taller.
    expect(snapIndex(SHORT, 520, 0.2, OPTIONS)).toBe(2)
    expect(snapIndex(SHORT, 520, GESTURE.flingPxPerMs, OPTIONS)).toBe(2)
    // A slow pull down that springs back names the smaller.
    expect(snapIndex(SHORT, 440, -0.05, OPTIONS)).toBe(1)
    expect(snapIndex(SHORT, 467, 0, OPTIONS)).toBe(1)
  })

  it('has nothing to land on without stops', () => {
    expect(snapIndex([], 10, 0, OPTIONS)).toBe(-1)
  })
})

describe('who takes a finger on a drawer', () => {
  it('waits until the finger has moved past the slop', () => {
    expect(claimOf(0, 0, SLOP, AT_TOP, false)).toBe('wait')
    expect(claimOf(0, SLOP, SLOP, AT_TOP, false)).toBe('wait')
    expect(claimOf(SLOP, 0, SLOP, AT_TOP, false)).toBe('wait')
  })

  it('leaves a sideways finger to what is under it: a swipe row, a month', () => {
    expect(claimOf(-(SLOP + 1), 2, SLOP, AT_TOP, true)).toBe('release')
  })

  it('takes a pull down once the content is at its top, and leaves it to the scroll before', () => {
    expect(claimOf(1, SLOP + 1, SLOP, AT_TOP, false)).toBe('drawer')
    expect(claimOf(0, 1, SLOP, SCROLLED, false)).toBe('release')
  })

  it('takes a push up while the drawer can grow, then leaves it to the scroll', () => {
    expect(claimOf(0, -(SLOP + 1), SLOP, SCROLLED, true)).toBe('drawer')
    expect(claimOf(0, -1, SLOP, AT_TOP, false)).toBe('release')
    // Content with nothing to scroll: the drawer gives a little at its top.
    expect(claimOf(0, -(SLOP + 1), SLOP, STILL, false)).toBe('drawer')
  })
})
