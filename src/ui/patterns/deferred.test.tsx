import { act, render, screen, waitFor } from '@testing-library/react'
import { Suspense, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { deferred, useDeferredCode } from './deferred'

const OPENED = 'opened'

describe('code that is fetched at rest (D-543)', () => {
  it('opens with no loading word once it was fetched, and only fetches once', async () => {
    const load = vi.fn(() => Promise.resolve(({ name }: { readonly name: string }) => <p>{name}</p>))
    const Later = deferred(load)
    function Screen() {
      useDeferredCode()
      return null
    }
    render(<Screen />)
    await waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1)
    })
    await Promise.resolve()
    render(
      <Suspense fallback="loading">
        <Later name="drawer" />
      </Suspense>,
    )
    expect(screen.getByText('drawer')).toBeTruthy()
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('fetches as it opens where nothing fetched it before', async () => {
    let arrive: () => void = () => undefined
    const Later = deferred(
      () =>
        new Promise<() => ReactNode>((resolve) => {
          arrive = () => {
            resolve(() => <p>{OPENED}</p>)
          }
        }),
    )
    await act(async () => {
      render(
        <Suspense fallback="loading">
          <Later />
        </Suspense>,
      )
      await Promise.resolve()
    })
    expect(screen.getByText('loading')).toBeTruthy()
    await act(async () => {
      arrive()
      await Promise.resolve()
    })
    expect(screen.getByText(OPENED)).toBeTruthy()
  })
})
