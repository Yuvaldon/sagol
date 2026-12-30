import { describe, expect, it } from 'vitest'
import { marksInSight } from './fill'

describe('where the marks fill a new leave (D-511, S4)', () => {
  it('fills it on the timeline alone: a mark out of sight fills nothing', () => {
    expect(marksInSight('board', 'timeline')).toBe(true)
    expect(marksInSight('board', 'calendar')).toBe(false)
    expect(marksInSight('today', 'timeline')).toBe(false)
  })
})
