import { describe, expect, it } from 'vitest'
import { coupled, draggedProgress, openHeight, staysOpen, type SplitFrame } from './split'

// A phone of 412×915 under the board's head: 740 px for the calendar, 80 for the tab bar, five weeks of 44 px.
const FRAME: SplitFrame = { height: 740, reserve: 80, monthMin: 260 }
const SNAP = { projectionMs: 180, flingPxPerMs: 0.5 }

describe('the split of the month and the day (D-501)', () => {
  it('opens to half the room, and never squeezes a week below a touch', () => {
    expect(openHeight(FRAME, 0.5)).toBe(330)
    expect(openHeight({ ...FRAME, height: 500 }, 0.5)).toBe(160)
    expect(openHeight({ ...FRAME, height: 300 }, 0.5)).toBe(0)
  })

  it('moves the month and the panel by one number: the month takes what the panel leaves', () => {
    expect(coupled(0, FRAME)).toEqual({ month: 660, panel: 0 })
    expect(coupled(330, FRAME)).toEqual({ month: 330, panel: 410 })
    for (const progress of [0, 12, 79, 80, 81, 200, 330]) {
      const { month, panel } = coupled(progress, FRAME)
      expect(month + Math.max(0, panel - Math.min(progress, FRAME.reserve))).toBe(660)
    }
  })

  it('grows the panel under the tab bar with its first pixels, so a closed panel draws nothing', () => {
    expect(coupled(10, FRAME).panel).toBe(20)
    expect(coupled(80, FRAME).panel).toBe(160)
    expect(coupled(-20, FRAME)).toEqual({ month: 660, panel: 0 })
    expect(coupled(900, FRAME).month).toBe(0)
  })

  it('follows the finger down one to one and gives above the open height', () => {
    const give = (overshoot: number) => overshoot / 4
    expect(draggedProgress(330, 100, give)).toBe(230)
    expect(draggedProgress(330, 500, give)).toBe(0)
    expect(draggedProgress(330, -40, give)).toBe(340)
  })

  it('closes on a release near closed or on a fling down, and stays open otherwise', () => {
    expect(staysOpen(330, 300, 0, SNAP)).toBe(true)
    expect(staysOpen(330, 120, 0, SNAP)).toBe(false)
    expect(staysOpen(330, 310, 0.8, SNAP)).toBe(false)
    expect(staysOpen(330, 140, -0.8, SNAP)).toBe(true)
    expect(staysOpen(0, 0, 0, SNAP)).toBe(false)
  })
})
