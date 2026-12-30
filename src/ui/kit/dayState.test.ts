import { describe, expect, it } from 'vitest'
import { runLengths } from './dayState'

// The runs a strip and a month draw (D-524). Test data only.

const day = (state: 'base' | 'round' | 'away' | 'pending', leave_id: string | null = null) => ({ state, leave_id })

describe('the runs of a strip and a month (D-524)', () => {
  it('draws days alike as one run, from its first day', () => {
    expect(runLengths([day('base'), day('base'), day('round'), day('base')])).toEqual([2, 0, 1, 1])
  })

  it('ends a run with its leave', () => {
    expect(runLengths([day('pending', 'a'), day('pending', 'a'), day('pending', 'b')])).toEqual([2, 0, 1])
  })

  it('ends every run at the end of a row, and at a day with nothing to draw', () => {
    expect(runLengths([day('base'), day('base'), day('base'), day('base')], 2)).toEqual([2, 0, 2, 0])
    expect(runLengths([null, day('base'), {}, day('base')])).toEqual([1, 1, 1, 1])
  })
})
