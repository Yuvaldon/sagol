import { afterEach, describe, expect, it } from 'vitest'
import { rowKeeps, sideLanding } from './sideTrack'

describe('what a finger leaves in sight (D-556)', () => {
  const WIDTH = 400
  it('goes to what comes in, once a third of it has, and back before', () => {
    expect(sideLanding(140, WIDTH, 0)).toBe(1)
    expect(sideLanding(-140, WIDTH, 0)).toBe(-1)
    expect(sideLanding(120, WIDTH, 0)).toBe(0)
    expect(sideLanding(0, WIDTH, 0)).toBe(0)
  })

  it('goes with a quick finger however little it moved, and stays when the finger turned back', () => {
    expect(sideLanding(30, WIDTH, 0.8)).toBe(1)
    expect(sideLanding(-30, WIDTH, -0.8)).toBe(-1)
    expect(sideLanding(200, WIDTH, -0.8)).toBe(0)
    expect(sideLanding(-200, WIDTH, 0.8)).toBe(0)
  })
})

describe('who takes a finger that goes sideways over a day (D-590)', () => {
  afterEach(() => {
    document.body.replaceChildren()
  })

  const inside = (html: string) => {
    document.body.innerHTML = `<div dir="rtl" style="direction: rtl">${html}</div>`
    return document.body.querySelector('[data-here]')
  }

  it('leaves a closed row the way that opens it, and takes the other', () => {
    const words = inside('<div data-swipes="closed"><button data-here>א</button></div>')
    expect([rowKeeps(words, 20), rowKeeps(words, -20)]).toEqual([true, false])
  })

  it('leaves a row that stands open both ways', () => {
    const words = inside('<div data-swipes="open"><button data-here>א</button></div>')
    expect([rowKeeps(words, 20), rowKeeps(words, -20)]).toEqual([true, true])
  })

  it('leaves the buttons of an opened row, and what asks to keep a finger, to themselves', () => {
    expect(rowKeeps(inside('<div data-unfold><button><i data-here></i></button></div>'), -20)).toBe(true)
    expect(rowKeeps(inside('<div data-side-drag="off"><b data-here></b></div>'), -20)).toBe(true)
  })

  it('takes it from any other row, a title and empty room', () => {
    expect(rowKeeps(inside('<li><button data-here>א</button></li>'), 20)).toBe(false)
    expect(rowKeeps(inside('<div data-unfold><p data-here></p></div>'), 20)).toBe(false)
    expect(rowKeeps(null, 20)).toBe(false)
  })
})
