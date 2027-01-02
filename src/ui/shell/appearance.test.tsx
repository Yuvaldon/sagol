import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PWA } from '@config'
import { useEntryAppearance } from './appearance'

vi.mock('@logic', () => ({ useDeviceAppearance: () => 'light', useKnownAppearance: () => 'light' }))

describe("the phone's bar as the app opens (D-583)", () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.head.innerHTML = '<meta name="theme-color" content="opening">'
    document.documentElement.style.setProperty('--color-canvas', 'canvas')
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps its first color until the browser is done loading, and is the canvas from then on', () => {
    const bar = () => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content
    renderHook(useEntryAppearance)
    expect(bar()).toBe('opening')
    vi.advanceTimersByTime(PWA.openingMs)
    expect(bar()).toBe('canvas')
  })
})
