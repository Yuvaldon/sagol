import { afterEach, describe, expect, it, vi } from 'vitest'
import { OwnTurn, type Written } from './ownShown'

const wrote = (declined: boolean): Written => ({ events: [], nameOf: () => '', declined, roomy: false })
const MINE = wrote(true)
const ALL = wrote(false)

describe('one calendar of the reader after the other (D-592)', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('opens from the other, which is still drawn or has just gone, and never from itself', () => {
    const turn = new OwnTurn()
    expect(turn.leftFor(true)).toBeNull()
    const gone = turn.shows(false, ALL)
    expect(turn.leftFor(true)).toBe(ALL)
    gone()
    expect(turn.leftFor(true)).toBe(ALL)
    expect(turn.leftFor(false)).toBeNull()
  })

  it('does not open from one that went a while ago', () => {
    vi.useFakeTimers({ toFake: ['performance'] })
    const turn = new OwnTurn()
    turn.shows(true, MINE)()
    vi.advanceTimersByTime(2000)
    expect(turn.leftFor(false)).toBeNull()
  })

  it('keeps the newest: the one that goes last does not hide the one that came', () => {
    const turn = new OwnTurn()
    const gone = turn.shows(false, ALL)
    turn.shows(true, MINE)
    gone()
    expect(turn.leftFor(false)).toBe(MINE)
  })
})
