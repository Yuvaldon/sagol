import { addDays, daysBetween, weekdayOf } from '@domain'
import type { CalendarDate } from '@contracts'
import { DATE_WINDOW } from '@config'
import { describe, expect, it } from 'vitest'
import { dayInSight, insideReach, isWeekend, middleDay, openingDay, reachFor, reachWindow, startsWeek } from './reach'

const TODAY: CalendarDate = '2026-11-11'

describe('the days a phone’s timeline holds around those in sight (D-511, G2 and G3)', () => {
  it('opens on the Sunday of the week of the day it is on', () => {
    expect(openingDay(TODAY)).toBe('2026-11-08')
    expect(openingDay('2026-11-08')).toBe('2026-11-08')
    expect(openingDay('2026-11-14')).toBe('2026-11-08')
  })

  it('reads whole weeks on both sides, never more than a window may hold', () => {
    const reach = reachFor(null, TODAY, 14)
    expect(weekdayOf(reach.from)).toBe(0)
    expect(weekdayOf(reach.to)).toBe(6)
    expect(daysBetween(reach.from, TODAY)).toBeGreaterThan(28)
    expect(daysBetween(TODAY, reach.to)).toBeGreaterThan(28)
    expect(daysBetween(reach.from, reach.to) + 1).toBeLessThanOrEqual(DATE_WINDOW.maxDays)
  })

  it('keeps the days it holds while the days in sight are far from both ends, and reads others near an end', () => {
    const held = reachFor(null, TODAY, 14)
    expect(reachFor(held, addDays(TODAY, 7), 14)).toBe(held)
    for (const lead of [held.from, addDays(held.to, -13)]) {
      const next = reachFor(held, lead, 14)
      expect(next).not.toEqual(held)
      expect(daysBetween(next.from, lead)).toBeGreaterThan(28)
      expect(daysBetween(addDays(lead, 13), next.to)).toBeGreaterThan(28)
    }
  })

  it('names the month most of the days in sight belong to, by their middle day', () => {
    expect(middleDay('2026-11-28', 7)).toBe('2026-12-01')
    expect(middleDay('2026-11-26', 7)).toBe('2026-11-29')
  })

  it('keeps the first day in sight where all the days in sight are held', () => {
    const reach = { from: '2026-11-01', to: '2026-11-30' } as const
    expect(insideReach(reach, '2026-10-20', 7)).toBe('2026-11-01')
    expect(insideReach(reach, '2026-11-29', 7)).toBe('2026-11-24')
    expect(insideReach(reach, '2026-11-10', 7)).toBe('2026-11-10')
  })

  it('leaves the board on the marked day, else on today, each while in sight, else on the first day in sight', () => {
    expect(dayInSight('2026-11-08', 14, TODAY, '2026-11-13')).toBe('2026-11-13')
    expect(dayInSight('2026-11-08', 14, TODAY, '2026-11-22')).toBe(TODAY)
    expect(dayInSight('2026-11-08', 14, TODAY, undefined)).toBe(TODAY)
    expect(dayInSight('2026-11-12', 14, TODAY, undefined)).toBe('2026-11-12')
  })

  it('knows where a week starts and which days are the weekend', () => {
    const week = Array.from({ length: 7 }, (_, index) => addDays('2026-11-08', index))
    expect(week.map(startsWeek)).toEqual([true, false, false, false, false, false, false])
    expect(week.map(isWeekend)).toEqual([false, false, false, false, false, true, true])
  })

  it('is a free window of the board', () => {
    const window = reachWindow(reachFor(null, TODAY, 14), TODAY)
    expect(window).toMatchObject({ kind: 'custom', holdsToday: true, rotationId: null })
    expect(window.days[0]).toBe(window.from)
    expect(window.days.at(-1)).toBe(window.to)
  })
})
