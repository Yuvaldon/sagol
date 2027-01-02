import { addDays, daysBetween, weekdayOf } from '@domain'
import type { CalendarDate } from '@contracts'
import { DATE_WINDOW } from '@config'
import { describe, expect, it } from 'vitest'
import { datePressed, dayBeside, dayInSight, daysInSight, leadHolding, monthHolding, isInSight, dayOfMonth, dayPressed, isWeekend, middleDay, monthReach, monthSight, monthWeeks, movementsReach, openingDay, opensRisen, reachFor, reachWindow, startsWeek, turnBeside, widerReach, yearMonths } from './reach'

const TODAY: CalendarDate = '2026-11-11'

describe('whether a day is in sight (D-552)', () => {
  it('counts both ends, and a list of days that stands still', () => {
    expect(isInSight({ from: TODAY, to: TODAY }, TODAY)).toBe(true)
    expect(isInSight({ from: '2026-11-08', to: TODAY }, TODAY)).toBe(true)
    expect(isInSight({ from: '2026-11-12', to: '2026-11-18' }, TODAY)).toBe(false)
    expect(isInSight({ from: '2026-11-01', to: '2026-11-10' }, TODAY)).toBe(false)
  })

  it('counts the days of a timeline from the first of them', () => {
    expect(daysInSight('2026-11-08', 3)).toEqual({ from: '2026-11-08', to: '2026-11-10' })
  })

  it('knows the days a month is about, and not the ones it borrows from its neighbours', () => {
    expect(monthSight('2026-11-20')).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(isInSight(monthSight('2026-10-04'), TODAY)).toBe(false)
  })
})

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

describe('the days of a phone’s calendar (D-518)', () => {
  it('shows the whole weeks of the month, and reads a day more on either side', () => {
    const weeks = monthWeeks(TODAY)
    expect(weeks.map((week) => [week[0], week.at(-1)])).toEqual([
      ['2026-11-01', '2026-11-07'],
      ['2026-11-08', '2026-11-14'],
      ['2026-11-15', '2026-11-21'],
      ['2026-11-22', '2026-11-28'],
      ['2026-11-29', '2026-12-05'],
    ])
    expect(monthReach(TODAY)).toEqual({ from: '2026-10-31', to: '2026-12-06' })
    expect([monthWeeks('2026-02-10').length, monthWeeks('2027-01-10').length]).toEqual([4, 6])
  })

  it('raises today in its own month, and the first day of another', () => {
    expect(dayOfMonth('2026-11-20', TODAY)).toBe(TODAY)
    expect(dayOfMonth('2026-12-20', TODAY)).toBe('2026-12-01')
  })

  it('opens risen on a day another view was left on, and on the month otherwise', () => {
    expect([TODAY, '2026-12-01', '2026-11-18', '2026-12-02'].map((day) => opensRisen(day, TODAY))).toEqual([false, false, true, true])
  })
})

describe('the year to jump by (D-518)', () => {
  it('holds the months of three years, each from its own weekday', () => {
    const years = yearMonths(TODAY)
    expect(years.map(({ year, months }) => [year, months.length])).toEqual([
      ['2025', 12],
      ['2026', 12],
      ['2027', 12],
    ])
    const november = years[1]?.months[10]
    expect([november?.first, november?.lead, november?.days.length, november?.days.at(-1)]).toEqual(['2026-11-01', 0, 30, '2026-11-30'])
    expect([years[1]?.months[1]?.days.length, years[1]?.months[9]?.lead]).toEqual([28, 4])
  })
})

describe('the days a phone’s movements read (D-519)', () => {
  it('grows at the end a scroll comes near, up to what a window may hold', () => {
    const first = movementsReach(TODAY)
    expect(first.from < TODAY && first.to > TODAY).toBe(true)
    const before = widerReach(first, 'before')
    expect([before.from < first.from, before.to]).toEqual([true, first.to])
    let reach = first
    for (let step = 0; step < 20; step += 1) reach = widerReach(reach, 'after')
    expect(daysBetween(reach.from, reach.to) + 1).toBe(DATE_WINDOW.maxDays)
    expect(widerReach(reach, 'before')).toBe(reach)
  })
})

describe('what a press on a day of the calendar does (D-538)', () => {
  const [DAY, OTHER] = ['2026-11-18', '2026-11-19'] as const

  it('in the whole month chooses the day and no more; on the chosen one, raises it', () => {
    expect(dayPressed(DAY, null, 0)).toEqual({ chooses: true, stop: 0 })
    expect(dayPressed(DAY, OTHER, 0)).toEqual({ chooses: true, stop: 0 })
    expect(dayPressed(DAY, DAY, 0)).toEqual({ chooses: false, stop: 1 })
  })

  it('over half a screen goes to another day, and on the chosen one back to the month', () => {
    expect(dayPressed(DAY, OTHER, 1)).toEqual({ chooses: true, stop: 1 })
    expect(dayPressed(DAY, DAY, 1)).toEqual({ chooses: false, stop: 0 })
  })

  it('in the strip above a whole day goes to another day, and on the chosen one does nothing', () => {
    expect(dayPressed(DAY, OTHER, 2)).toEqual({ chooses: true, stop: 2 })
    expect(dayPressed(DAY, DAY, 2)).toEqual({ chooses: false, stop: 2 })
  })
})

describe('a press on a date of the timeline (D-564)', () => {
  it('marks it, opens it once it is marked, and then lets go of both', () => {
    expect(datePressed('2026-11-15', undefined, false)).toEqual({ toggles: true, open: false })
    expect(datePressed('2026-11-15', '2026-11-15', false)).toEqual({ toggles: false, open: true })
    expect(datePressed('2026-11-15', '2026-11-15', true)).toEqual({ toggles: true, open: false })
  })

  it('takes the open day to another date', () => {
    expect(datePressed('2026-11-16', '2026-11-15', true)).toEqual({ toggles: true, open: true })
    expect(datePressed('2026-11-16', '2026-11-15', false)).toEqual({ toggles: true, open: false })
  })
})

describe('a step from a day to the one beside it (D-590)', () => {
  it('goes one day on or back, over the end of a month and of a year', () => {
    expect(dayBeside('2026-11-30', 1)).toBe('2026-12-01')
    expect(dayBeside('2027-01-01', -1)).toBe('2026-12-31')
  })

  it('leaves the month as it is while the day is in it, and brings the day’s own once it is not', () => {
    expect(monthHolding('2026-11-11', '2026-11-30')).toBe('2026-11-11')
    expect(monthHolding('2026-11-11', '2026-12-01')).toBe('2026-12-01')
  })

  it('turns the month above half a screen at its two ends, and where a day of a neighbour is chosen in it (D-591)', () => {
    expect(['2026-11-30', '2026-11-29', '2026-11-01', '2026-12-01'].map((day) => turnBeside('2026-11-11', day, 1))).toEqual([1, null, -1, 1])
    expect(turnBeside('2026-11-11', '2026-10-31', 1)).toBe(-1)
  })

  it('turns the one week above the whole day where the week ends, whatever the month (D-591)', () => {
    expect(['2026-11-14', '2026-11-15', '2026-11-11', '2026-11-30'].map((day) => turnBeside('2026-11-11', day, 2))).toEqual([1, -1, null, null])
  })

  it('moves the timeline by as many days as bring the day into sight, and by none when it is there', () => {
    expect(leadHolding('2026-11-08', 14, '2026-11-21')).toBe('2026-11-08')
    expect(leadHolding('2026-11-08', 14, '2026-11-22')).toBe('2026-11-09')
    expect(leadHolding('2026-11-08', 14, '2026-11-07')).toBe('2026-11-07')
  })
})
