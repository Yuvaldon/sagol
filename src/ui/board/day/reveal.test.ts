import { describe, expect, it } from 'vitest'
import { fits, type Window } from './reveal'

const SEEN: Window = { scrollTop: 0, height: 400, over: 0, under: 80 }

describe('a row that opens where the list stands (D-569)', () => {
  it('fits when all of it is above what covers the end of the list', () => {
    expect(fits({ top: 20, height: 300 }, SEEN)).toBe(true)
    expect(fits({ top: 20, height: 301 }, SEEN)).toBe(false)
  })

  it('does not fit once its top is scrolled away, or under a heading that waits there', () => {
    expect(fits({ top: 60, height: 100 }, { ...SEEN, scrollTop: 50 })).toBe(true)
    expect(fits({ top: 60, height: 100 }, { ...SEEN, scrollTop: 50, over: 34 })).toBe(false)
  })
})
