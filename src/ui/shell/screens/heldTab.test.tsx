import { BOARD } from '@config'
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Button } from 'react-aria-components'
import { describe, expect, it, vi } from 'vitest'
import { useHeldTab } from './heldTab'
import { ViewColumn } from './ViewColumn'

const TAB = 'tab'
const pause = (ms: number) => act(() => new Promise((resolve) => setTimeout(resolve, ms)))

async function bar(onPress: () => void) {
  function Bar() {
    const held = useHeldTab(['calendar', 'timeline'], () => undefined)
    return (
      <>
        {held.open ? <ViewColumn views={['calendar', 'timeline']} current="calendar" pointed={held.pointed} onPick={held.close} onClose={held.close} onOutside={held.pressedOutside} /> : null}
        <Button
          ref={held.bindTab}
          onPointerDownCapture={held.hold.onPointerDown}
          onPointerMove={held.hold.onPointerMove}
          onPointerUpCapture={held.hold.onPointerUp}
          onPointerCancel={held.hold.onPointerCancel}
          onPress={() => {
            if (!held.hold.consumed()) onPress()
          }}
        >
          {TAB}
        </Button>
      </>
    )
  }
  const router = createRouter({ routeTree: createRootRoute({ component: Bar }), history: createMemoryHistory({ initialEntries: ['/'] }) })
  render(<RouterProvider router={router as never} />)
  return screen.findByRole('button', { name: TAB })
}

const finger = { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 }

describe('a finger held on the board’s tab (D-566)', () => {
  it('opens the views, and a press on the tab then only closes them', async () => {
    const onPress = vi.fn()
    const tab = await bar(onPress)
    fireEvent.pointerDown(tab, finger)
    await pause(BOARD.holdMs + 50)
    expect(screen.getByRole('group')).toBeTruthy()
    fireEvent.pointerUp(tab, finger)
    fireEvent.click(tab)
    await pause(20)
    expect(screen.getByRole('group')).toBeTruthy()
    for (const closed of [true, false]) {
      fireEvent.pointerDown(tab, finger)
      fireEvent.pointerUp(tab, finger)
      fireEvent.click(tab)
      await pause(BOARD.holdMs + 50)
      expect(screen.queryByRole('group')).toBeNull()
      expect(onPress).toHaveBeenCalledTimes(closed ? 0 : 1)
    }
  })
})
