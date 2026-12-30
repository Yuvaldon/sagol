import { describe, expect, it } from 'vitest'
import { placeAt, placeOf, placeStyle, placeText } from './floating'

// Test data only (iron rule 4).

const FALLBACK = { x: 0, y: 0.5 }
const FRAME = { left: 10, top: 20, width: 400, height: 800 }
const CONTROL = { width: 40, height: 40 }

describe('the place of a floating control (D-507)', () => {
  it('is a share of the room it has, and never leaves the frame', () => {
    expect(placeAt({ left: 10, top: 20 }, CONTROL, FRAME)).toEqual({ x: 0, y: 0 })
    expect(placeAt({ left: 190, top: 400 }, CONTROL, FRAME)).toEqual({ x: 0.5, y: 0.5 })
    expect(placeAt({ left: -500, top: 5000 }, CONTROL, FRAME)).toEqual({ x: 0, y: 1 })
    expect(placeAt({ left: 50, top: 50 }, { width: 500, height: 900 }, FRAME)).toEqual({ x: 0, y: 0 })
  })

  it('reads back what it wrote, and anything else as the first place', () => {
    expect(placeOf(placeText({ x: 0.25, y: 1 }), FALLBACK)).toEqual({ x: 0.25, y: 1 })
    expect(placeOf('7,-3', FALLBACK)).toEqual({ x: 1, y: 0 })
    for (const kept of [null, '', '0.5', 'a,b', '1,', '1,2,3']) expect(placeOf(kept, FALLBACK)).toEqual(FALLBACK)
  })

  it('touches both edges whatever its size', () => {
    expect(placeStyle({ x: 1, y: 0 })).toEqual({ left: '100%', top: '0%', translate: '-100% 0%' })
  })
})
