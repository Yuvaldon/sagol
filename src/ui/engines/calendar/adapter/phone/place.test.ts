import { describe, expect, it } from 'vitest'
import { dayTop, eventLinesOf, inWords, landing, linesOf, monthWeekPx, placed, placedBeside, placeOf, turned } from './place'

const FRAME = { height: 700, reserve: 80, weeks: 5 }

describe('where a phone’s calendar stands (D-518)', () => {
  it('shares the room above the bar between the weeks, and keeps them low once the day rises', () => {
    expect(placed(0, FRAME, 0)).toMatchObject({ weekPx: 124, monthPx: 620, dayTopPx: 700, words: 1, pillPx: 18 })
    expect(placed(1, FRAME, 2)).toMatchObject({ weekPx: 40, monthPx: 200, dayTopPx: 206, dayPx: 494, risePx: 0, words: 0, pillPx: 4 })
    expect(placed(2, FRAME, 2)).toMatchObject({ weekPx: 40, monthPx: 40, dayTopPx: 46, dayPx: 654, risePx: 80 })
  })

  it('never squeezes a week under its low height', () => {
    expect(monthWeekPx({ height: 260, reserve: 80, weeks: 6 })).toBe(40)
  })

  it('finds the number a finger asks for, all along the way and back', () => {
    for (const at of [0, 0.3, 1, 1.4, 2]) expect(placeOf(dayTop(at, FRAME), FRAME)).toBeCloseTo(at)
    expect(placeOf(900, FRAME)).toBe(0)
    expect(placeOf(-50, FRAME)).toBe(2)
  })

  it('lands on the nearest stop, and a throw goes one stop on in its direction', () => {
    expect([0.2, 0.6, 1.4, 1.6].map((at) => landing(at, 1, 0))).toEqual([0, 1, 1, 2])
    expect(landing(0.2, 0, -1)).toBe(1)
    expect(landing(1.2, 1, -1)).toBe(2)
    expect(landing(1.8, 2, 1)).toBe(1)
    expect(landing(0.8, 1, 1)).toBe(0)
    expect(landing(0.1, 0, 1)).toBe(0)
  })

  it('names as many as fit whole, and leaves the count its room', () => {
    expect(linesOf(124, 5)).toBe(2)
    expect(linesOf(80, 2)).toBe(2)
    expect(linesOf(80, 3)).toBe(1)
    expect(linesOf(60, 3)).toBe(1)
  })

  it('lets the lines of the cells go as the day takes the screen, and not before (D-536)', () => {
    expect([0, 1].map((at) => placed(at, FRAME, 0).lines)).toEqual([1, 1])
    expect(placed(1.3, FRAME, 0).lines).toBeLessThan(1)
    expect(placed(2, FRAME, 0).lines).toBe(0)
  })

  it('turns a request into its line only once it is nearly as thin as one (D-536)', () => {
    expect([0, 0.5, 0.7].map((at) => placed(at, FRAME, 0).thin)).toEqual([0, 0, 0])
    expect(placed(1, FRAME, 0).thin).toBeCloseTo(1)
    expect(placed(2, FRAME, 0).thin).toBeCloseTo(1)
  })

  it('writes in two lines only where every one of them has the room (D-536)', () => {
    expect(inWords(120, 2)).toBe(true)
    expect(inWords(90, 2)).toBe(false)
    expect(inWords(73, 0)).toBe(true)
    expect(placed(0, { ...FRAME, writes: 'words' }, 0)).toMatchObject({ pillTopPx: 38, pillPx: 32, words: 1 })
    expect(placed(0, { ...FRAME, writes: 'names' }, 0)).toMatchObject({ pillPx: 18 })
    expect(placed(1, { ...FRAME, writes: 'words' }, 0)).toMatchObject({ weekPx: 48, pillPx: 3, words: 0 })
    expect(eventLinesOf(124, 9)).toBe(3)
  })
})

describe('the day while the month above it turns (D-591)', () => {
  const FIVE = placed(1, FRAME, 0)
  const SIX = placed(1, { ...FRAME, weeks: 6 }, 0)

  it('goes down a row as a month of six weeks comes in, and up again on the way back', () => {
    expect([0, 0.5, 1].map((share) => turned(FIVE, SIX, share).dayTopPx)).toEqual([206, 226, 246])
    expect([0, 0.5, 1].map((share) => turned(SIX, FIVE, share).dayTopPx)).toEqual([246, 226, 206])
  })

  it('is as tall as it ever has to be all the way, and leaves the month as it is', () => {
    expect([turned(FIVE, SIX, 0.5).dayPx, turned(SIX, FIVE, 0.5).dayPx]).toEqual([494, 494])
    expect(turned(SIX, FIVE, 0.5).monthPx).toBe(240)
  })
})

describe('a month beside its day (D-565)', () => {
  it('writes names while a week holds one with the count of the rest, and thin lines in lower ones', () => {
    const tall = placedBeside({ height: 400, reserve: 0, weeks: 5, writes: 'names' })
    expect([tall.words, tall.thin, tall.weekPx]).toEqual([1, 0, 80])
    // The name and the count stand closer there, and what one soldier's leave says in two lines stays as it is.
    expect([tall.pillTopPx, tall.pillStepPx]).toEqual([33, 19])
    expect(placedBeside({ height: 400, reserve: 0, weeks: 5, writes: 'words' }).pillStepPx).toBe(35)
    const low = placedBeside({ height: 330, reserve: 0, weeks: 5, writes: 'names' })
    expect([low.words, low.thin, low.weekPx, low.monthPx]).toEqual([0, 1, 66, 330])
  })
})
