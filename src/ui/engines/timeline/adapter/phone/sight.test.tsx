import type { CalendarDate } from '@contracts'
import { daysFrom } from '@logic'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SightController, type SightOptions } from './sight'

// When a press on the board of a phone counts (D-511, G5): what ends a finger's scroll is no press, and a move the board
// makes by itself, as when more days are read, takes no press away. Sample days, tests only.

const WIDTH = 390
const NAMES_PX = 110
const FIRST: CalendarDate = '2026-11-01'

describe('a press beside a scroll', () => {
  let scroller: HTMLElement
  let options: SightOptions
  let controller: SightController
  let now = 1000

  beforeEach(() => {
    vi.spyOn(performance, 'now').mockImplementation(() => now)
    scroller = document.createElement('div')
    scroller.style.direction = 'rtl'
    Object.defineProperty(scroller, 'clientWidth', { value: WIDTH })
    document.body.append(scroller)
    options = { days: daysFrom(FIRST, 60), namesPx: NAMES_PX, wanted: 14, counts: { fewest: 3, most: 14 }, opening: '2026-11-08', on: '2026-11-11', onSight: () => undefined, onRest: () => undefined, onCount: () => undefined }
    controller = new SightController(scroller, () => options)
    controller.layout()
    now += 1000
  })

  afterEach(() => {
    controller.dispose()
    scroller.remove()
    vi.restoreAllMocks()
  })

  it('is no press right after a finger scrolled the board', () => {
    scroller.scrollLeft -= 60
    scroller.dispatchEvent(new Event('scroll'))
    now += 20
    expect(controller.consumed()).toBe(true)
    now += 200
    expect(controller.consumed()).toBe(false)
  })

  it('is no press right after a finger scrolled the list', () => {
    scroller.scrollTop = 80
    scroller.dispatchEvent(new Event('scroll'))
    now += 20
    expect(controller.consumed()).toBe(true)
  })

  it('counts right after more days were read before the ones in sight', () => {
    const before = scroller.scrollLeft
    options = { ...options, days: daysFrom('2026-10-04', 88) }
    controller.layout()
    expect(scroller.scrollLeft).not.toBe(before)
    scroller.dispatchEvent(new Event('scroll'))
    now += 20
    expect(controller.consumed()).toBe(false)
  })
})
