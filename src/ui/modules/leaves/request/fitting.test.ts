import { describe, expect, it } from 'vitest'
import { fitting } from './fitting'

describe('how many kinds fit in one line (D-544)', () => {
  it('shows all of them where there is room, and then needs no "עוד"', () => {
    expect(fitting([60, 60, 60], 50, 190, 5)).toBe(3)
    expect(fitting([], 50, 190, 5)).toBe(0)
  })
  it('shows only whole ones, and keeps the place of "עוד"', () => {
    expect(fitting([60, 60, 60], 50, 189, 5)).toBe(2)
    expect(fitting([60, 60, 60], 50, 179, 5)).toBe(1)
  })
  it('shows one at least', () => {
    expect(fitting([300, 60], 50, 100, 5)).toBe(1)
  })
})
