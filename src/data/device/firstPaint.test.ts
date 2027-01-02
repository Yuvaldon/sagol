// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { paintFirst } from './firstPaint'

// Test data only (iron rule 4).

const LOOK = { key: 'look', dark: '(dark)', canvas: 'night' }

function open(kept: string | null, deviceIsDark: boolean): { readonly appearance: string | undefined; readonly bar: string | undefined } {
  if (kept !== null) localStorage.setItem(LOOK.key, kept)
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === LOOK.dark && deviceIsDark }))
  paintFirst(LOOK)
  return { appearance: document.documentElement.dataset.appearance, bar: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content }
}

describe('the page before the app runs (D-581)', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="theme-color" content="day">'
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    localStorage.clear()
    delete document.documentElement.dataset.appearance
  })

  it.each([
    { kept: null, device: true, appearance: 'dark', bar: 'night' },
    { kept: null, device: false, appearance: undefined, bar: 'day' },
    { kept: 'system', device: true, appearance: 'dark', bar: 'night' },
    { kept: 'light', device: true, appearance: undefined, bar: 'day' },
    { kept: 'dark', device: false, appearance: 'dark', bar: 'night' },
  ])('kept $kept on a device that is dark: $device', ({ kept, device, appearance, bar }) => {
    expect(open(kept, device)).toEqual({ appearance, bar })
  })

  it('follows the device where nothing can be read', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied')
    })
    expect(open(null, true).appearance).toBe('dark')
  })

  it('runs alone, as it is written into the page', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    // eslint-disable-next-line @typescript-eslint/no-implied-eval, @typescript-eslint/no-unsafe-call
    new Function(`(${paintFirst.toString()})(${JSON.stringify(LOOK)})`)()
    expect(document.documentElement.dataset.appearance).toBe('dark')
  })
})
