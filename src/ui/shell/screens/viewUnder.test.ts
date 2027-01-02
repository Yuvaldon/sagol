import { SHELL } from '@config'
import { describe, expect, it } from 'vitest'
import { rowUnder } from './viewUnder'

const { firstPx, stepPx, fingerPx, asidePx } = SHELL.views

describe('the view a finger points at over the board tab (D-566)', () => {
  it('is the row just above the finger, from the lowest up', () => {
    expect(rowUnder(0, firstPx - fingerPx, 3)).toBe(0)
    expect(rowUnder(10, firstPx - fingerPx + stepPx, 3)).toBe(1)
    expect(rowUnder(-60, firstPx - fingerPx + 2 * stepPx, 3)).toBe(2)
  })

  it('is none while the finger rests on the tab, past the last row, or far to a side', () => {
    expect(rowUnder(0, 0, 3)).toBeNull()
    expect(rowUnder(0, firstPx + 3 * stepPx, 3)).toBeNull()
    expect(rowUnder(asidePx + 1, firstPx, 3)).toBeNull()
  })
})
