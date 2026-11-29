import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SwipeRow, type SwipeAnswer } from './SwipeRow'

// The swipe row (D-498) for the keyboard and a reader: the squares are buttons after the row, reaching one opens the
// row and Escape closes it; a row offers only the squares its actor may use. Sample data, tests only.

const ROW = 'row'
const MARK = 'mark'
const IMPACT = 'impact'
const OUTSIDE = 'outside'

function marked(name: string) {
  return [name, MARK].join(' ')
}

function impact(name: string) {
  return [name, IMPACT].join(' ')
}

function Row({ name, approve, reject, onOpen = () => undefined }: { readonly name: string; readonly approve: SwipeAnswer | null; readonly reject: SwipeAnswer | null; readonly onOpen?: () => void }) {
  return (
    <SwipeRow approve={approve} reject={reject} onOpen={onOpen} className={ROW} whenOpen={() => <span>{impact(name)}</span>}>
      {(open) => (
        <>
          <span>{name}</span>
          {open ? null : <span>{marked(name)}</span>}
        </>
      )}
    </SwipeRow>
  )
}

function answer(label: string) {
  return { label, onAnswer: vi.fn() }
}

describe('the swipe row', () => {
  it('opens when the keyboard reaches a square, answers with it, and closes on Escape', async () => {
    const user = userEvent.setup()
    const approve = answer('אישור א')
    const reject = answer('דחייה א')
    const onOpen = vi.fn()
    render(<Row name="א" approve={approve} reject={reject} onOpen={onOpen} />)
    expect(screen.getByText(marked('א'))).toBeTruthy()
    await user.tab()
    await user.keyboard('{Enter}')
    expect(onOpen).toHaveBeenCalledTimes(1)
    await user.tab()
    expect(screen.getByRole('button', { name: 'אישור א' })).toBe(document.activeElement)
    // The squares take the marker's place, and the impact line grows the row.
    expect(screen.queryByText(marked('א'))).toBeNull()
    expect(screen.getByText(impact('א'))).toBeTruthy()
    await user.tab()
    expect(screen.getByRole('button', { name: 'דחייה א' })).toBe(document.activeElement)
    await user.keyboard('{Escape}')
    expect(screen.getByText(marked('א'))).toBeTruthy()
    expect(screen.queryByText(impact('א'))).toBeNull()
    // Escape gives the keyboard back to the row, so the squares follow it again.
    await user.tab()
    await user.tab()
    await user.keyboard('{Enter}')
    expect(approve.onAnswer).not.toHaveBeenCalled()
    expect(reject.onAnswer).toHaveBeenCalledTimes(1)
  })

  it('keeps one row open at a time, and a press outside closes it', async () => {
    const user = userEvent.setup()
    render(
      <>
        <Row name="א" approve={answer('אישור א')} reject={null} />
        <Row name="ב" approve={null} reject={answer('דחייה ב')} />
        <button type="button">{OUTSIDE}</button>
      </>,
    )
    act(() => {
      screen.getByRole('button', { name: 'אישור א' }).focus()
    })
    expect(screen.queryByText(marked('א'))).toBeNull()
    act(() => {
      screen.getByRole('button', { name: 'דחייה ב' }).focus()
    })
    expect(screen.getByText(marked('א'))).toBeTruthy()
    expect(screen.queryByText(marked('ב'))).toBeNull()
    fireEvent.pointerDown(screen.getByRole('button', { name: OUTSIDE }))
    expect(screen.getByText(marked('ב'))).toBeTruthy()
    await user.click(screen.getByRole('button', { name: OUTSIDE }))
  })

  it('offers only the squares given, and none for a row its actor may not answer', () => {
    render(
      <>
        <Row name="א" approve={answer('אישור א')} reject={null} />
        <Row name="ב" approve={null} reject={null} />
      </>,
    )
    expect(screen.getAllByRole('button', { name: /^אישור/ })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /^דחייה/ })).toBeNull()
    // The row with no squares is its button alone.
    expect(screen.getAllByRole('button')).toHaveLength(3)
  })
})
