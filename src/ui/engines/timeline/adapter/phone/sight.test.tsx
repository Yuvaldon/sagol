import { DOM } from '@config'
import type { CalendarDate } from '@contracts'
import { daysFrom } from '@logic'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DAY, SPLITTING, SightController, type SightOptions } from './sight'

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
    scroller.scrollTo = vi.fn()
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

describe('one finger on the board (D-561)', () => {
  let scroller: HTMLElement
  let controller: SightController
  const rests = vi.fn()
  const posts = () => [...scroller.querySelectorAll<HTMLElement>(DOM.fence)]
  const finger = (type: string, x: number, y: number) => {
    const event = new Event(type, { cancelable: true })
    Object.assign(event, { touches: type === 'touchend' ? [] : [{ clientX: x, clientY: y }] })
    scroller.dispatchEvent(event)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    scroller = document.createElement('div')
    scroller.style.direction = 'rtl'
    for (let post = 0; post < 2; post += 1) scroller.append(Object.assign(document.createElement('span'), { hidden: true }))
    for (const post of scroller.children) post.setAttribute('data-fence', '')
    Object.defineProperty(scroller, 'clientWidth', { value: WIDTH })
    scroller.getBoundingClientRect = () => DOMRect.fromRect({ width: WIDTH, height: 600 })
    document.body.append(scroller)
    const options: SightOptions = { days: daysFrom(FIRST, 60), namesPx: NAMES_PX, wanted: 7, counts: { fewest: 3, most: 14 }, opening: '2026-11-15', on: '2026-11-15', onSight: () => undefined, onRest: rests, onCount: () => undefined }
    controller = new SightController(scroller, () => options)
    controller.layout()
  })

  afterEach(() => {
    controller.dispose()
    scroller.remove()
    vi.useRealTimers()
  })

  it('moves it one way, the one it began, until the board rests', () => {
    finger('touchstart', 100, 300)
    finger('touchmove', 102, 301)
    expect(scroller.dataset['moves']).toBeUndefined()
    finger('touchmove', 120, 308)
    expect(scroller.dataset['moves']).toBe('days')
    finger('touchmove', 122, 380)
    expect(scroller.dataset['moves']).toBe('days')
    finger('touchend', 0, 0)
    expect(scroller.dataset['moves']).toBe('days')
    vi.runAllTimers()
    expect(scroller.dataset['moves']).toBeUndefined()
  })

  it('keeps where a swipe stops for as long as it glides, also when nothing was told of it for a while', () => {
    finger('touchstart', 100, 300)
    finger('touchmove', 140, 300)
    finger('touchend', 0, 0)
    scroller.scrollTo = vi.fn()
    scroller.scrollLeft -= 60
    vi.advanceTimersToNextTimer()
    expect(posts().some((post) => !post.hidden)).toBe(true)
    vi.runAllTimers()
    expect(posts().every((post) => post.hidden)).toBe(true)
  })

  it('never moves the days from the names', () => {
    finger('touchstart', WIDTH - 20, 300)
    finger('touchmove', WIDTH - 90, 302)
    expect(scroller.dataset['moves']).toBe('names')
  })

  it('stops as many days away as are in sight, on either side of where it began', () => {
    finger('touchstart', 100, 300)
    expect(posts().map((post) => post.hidden)).toEqual([false, false])
    // It stands on the fifteenth of the month, the fifteenth day that is read, with a week in sight.
    expect(posts().map((post) => post.style.insetInlineStart)).toEqual([expect.stringContaining('* 7)'), expect.stringContaining('* 21)')])
    finger('touchend', 0, 0)
    vi.runAllTimers()
    expect(posts().map((post) => post.hidden)).toEqual([true, true])
  })
})

describe('the edge of a day beside the board (D-596)', () => {
  it('leaves the days as wide as they are while it moves, and fits them to what it left once it rests', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const held = document.createElement('div')
    const scroller = document.createElement('div')
    scroller.style.direction = 'rtl'
    held.append(scroller)
    document.body.append(held)
    let width = WIDTH
    Object.defineProperty(scroller, 'clientWidth', { get: () => width })
    const onCount = vi.fn()
    const options: SightOptions = { days: daysFrom(FIRST, 60), namesPx: NAMES_PX, wanted: 14, counts: { fewest: 3, most: 14 }, opening: '2026-11-08', on: '2026-11-11', onSight: () => undefined, onRest: () => undefined, onCount }
    const controller = new SightController(scroller, () => options)
    controller.layout()
    const before = scroller.style.getPropertyValue(DAY)
    held.toggleAttribute(SPLITTING, true)
    width = 800
    controller.layout()
    expect(scroller.style.getPropertyValue(DAY)).toBe(before)
    held.toggleAttribute(SPLITTING, false)
    width = 530
    controller.layout()
    expect(scroller.style.getPropertyValue(DAY)).toBe(`${String((530 - NAMES_PX) / 14)}px`)
    // How many days there are is still what the reader asked for.
    expect(onCount).not.toHaveBeenCalled()
    controller.dispose()
    held.remove()
    vi.unstubAllGlobals()
  })
})
