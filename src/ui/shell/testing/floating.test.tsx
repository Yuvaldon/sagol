import { act, fireEvent, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { describe, expect, it, vi } from 'vitest'
import { useFloating, type Place } from './floating'

// The floating control under a finger (D-507): the button inside it keeps its presses, and a drag is still a drag, never
// a press as well. jsdom lays nothing out, so the frame and the control are given their boxes.

const NAME = 'tools'
const FRAME = { left: 0, top: 0, width: 400, height: 800 }
const SIZE = 40
const START: Place = { x: 0, y: 0 }

function Floating({ onPress, onDropped }: { readonly onPress: () => void; readonly onDropped: (place: Place) => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const control = useRef<HTMLButtonElement>(null)
  const floating = useFloating(frame, control, START, onDropped)
  return (
    <div
      ref={(element) => {
        frame.current = element
        if (element !== null) element.getBoundingClientRect = () => new DOMRect(FRAME.left, FRAME.top, FRAME.width, FRAME.height)
      }}
    >
      <div style={floating.style} onPointerDownCapture={floating.onPointerDownCapture}>
        <AriaButton
          ref={(element) => {
            control.current = element
            if (element !== null) element.getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE)
          }}
          aria-label={NAME}
          onPress={() => {
            if (!floating.wasDrag()) onPress()
          }}
        />
      </div>
    </div>
  )
}

const at = (clientX: number, clientY: number) => ({ clientX, clientY, pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch' })

describe('a floating control', () => {
  it('goes where it is dragged, and the release is no press', () => {
    const onPress = vi.fn()
    const onDropped = vi.fn()
    render(<Floating onPress={onPress} onDropped={onDropped} />)
    const button = screen.getByRole('button', { name: NAME })
    fireEvent.pointerDown(button, at(20, 20))
    fireEvent.pointerMove(button, at(100, 100))
    fireEvent.pointerMove(button, at(200, 400))
    fireEvent.pointerUp(button, at(200, 400))
    fireEvent.click(button)
    expect(onDropped).toHaveBeenCalledExactlyOnceWith({ x: 0.5, y: 0.5 })
    expect(onPress).not.toHaveBeenCalled()
  })

  it('is pressed when the finger barely moves, and once a drag is over', () => {
    vi.useFakeTimers()
    const onPress = vi.fn()
    const onDropped = vi.fn()
    render(<Floating onPress={onPress} onDropped={onDropped} />)
    const button = screen.getByRole('button', { name: NAME })
    fireEvent.pointerDown(button, at(20, 20))
    fireEvent.pointerMove(button, at(22, 21))
    fireEvent.pointerUp(button, at(22, 21))
    fireEvent.click(button)
    expect(onDropped).not.toHaveBeenCalled()
    expect(onPress).toHaveBeenCalledTimes(1)
    fireEvent.pointerDown(button, at(20, 20))
    fireEvent.pointerMove(button, at(300, 300))
    fireEvent.pointerUp(button, at(300, 300))
    act(() => {
      vi.runAllTimers()
    })
    fireEvent.click(button)
    expect(onPress).toHaveBeenCalledTimes(2)
    vi.useRealTimers()
  })

  it('is not pressed by a drag that begins while the one before it is still being forgotten', () => {
    vi.useFakeTimers()
    const onPress = vi.fn()
    render(<Floating onPress={onPress} onDropped={vi.fn()} />)
    const button = screen.getByRole('button', { name: NAME })
    // The first is let go beside the control, as at the corner of the screen: no press comes of it.
    fireEvent.pointerDown(button, at(20, 20))
    fireEvent.pointerMove(document.body, at(399, 799))
    fireEvent.pointerUp(document.body, at(399, 799))
    fireEvent.pointerDown(button, at(20, 20))
    fireEvent.pointerMove(button, at(300, 300))
    act(() => {
      vi.runAllTimers()
    })
    fireEvent.pointerUp(button, at(300, 300))
    fireEvent.click(button)
    expect(onPress).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})
