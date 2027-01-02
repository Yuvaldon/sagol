import { DEFERRED } from '@config'
import { act, render, screen, waitFor } from '@testing-library/react'
import { Component, Suspense, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { deferred, useDeferredCode } from './deferred'

const OPENED = 'opened'
const CLOSED = 'closed'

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

  it('says once that it did not arrive, and asks again only when it is opened again', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const load = vi.fn<() => Promise<() => ReactNode>>(
      // Long enough for the loading word to be on the screen.
      () =>
        new Promise((_, reject) => {
          setTimeout(() => {
            reject(new Error('offline'))
          }, 20)
        }),
    )
    const Later = deferred(load)
    class Door extends Component<{ readonly children: ReactNode }, { readonly failed: boolean }> {
      override state = { failed: false }
      static getDerivedStateFromError() {
        return { failed: true }
      }
      override render() {
        return this.state.failed ? CLOSED : this.props.children
      }
    }
    const open = () => (
      <Door>
        <Suspense fallback="loading">
          <Later />
        </Suspense>
      </Door>
    )
    const shown = async () => {
      let view: ReturnType<typeof render> | null = null
      await act(async () => {
        view = render(open())
        await Promise.resolve()
      })
      return view as ReturnType<typeof render> | null
    }
    const first = await shown()
    await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
    expect(screen.getByText(CLOSED)).toBeTruthy()
    await act(() => new Promise((resolve) => setTimeout(resolve, DEFERRED.againMs)))
    expect(load).toHaveBeenCalledTimes(1)
    first?.unmount()
    load.mockImplementation(() => Promise.resolve(() => <p>{OPENED}</p>))
    await shown()
    await act(() => new Promise((resolve) => setTimeout(resolve, 20)))
    expect(screen.getByText(OPENED)).toBeTruthy()
    quiet.mockRestore()
  })
})
