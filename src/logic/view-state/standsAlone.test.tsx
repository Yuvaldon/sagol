import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { fakePorts, wrapperOf } from '../testing/ports'
import { useStandsAlone } from './standsAlone'

const turned = (side: boolean) => renderHook(({ on }) => useStandsAlone(on), { wrapper: wrapperOf(fakePorts({})), initialProps: { on: side } })

describe('whether the board stands alone (D-480, D-595)', () => {
  it('does upright only once it was asked to', () => {
    const { result } = turned(false)
    expect(result.current.value).toBe(false)
    act(() => result.current.set(true))
    expect(result.current.value).toBe(true)
  })

  it("does on a phone's side until it is left, comes back when asked, and with the next turn", () => {
    const { result, rerender } = turned(true)
    expect(result.current.value).toBe(true)
    act(() => result.current.set(false))
    expect(result.current.value).toBe(false)
    act(() => result.current.set(true))
    expect(result.current.value).toBe(true)
    act(() => result.current.set(false))
    rerender({ on: false })
    // What is asked on its side says nothing of the phone upright.
    expect(result.current.value).toBe(false)
    rerender({ on: true })
    expect(result.current.value).toBe(true)
  })
})
