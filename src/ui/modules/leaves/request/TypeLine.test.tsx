import { LeaveTypeId, type LeaveType } from '@contracts'
import { t } from '@i18n'
import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TypeLine } from './TypeLine'

// Test data only (iron rule 4).

const type = (n: number, name: string) => ({ id: LeaveTypeId.parse(`00000000-0000-4000-8000-00000000000${String(n)}`), name }) as unknown as LeaveType
const TYPES = [type(1, 'אפטר'), type(2, 'מחלה'), type(3, 'אירוע'), type(4, 'קורס')]

describe('the line of kinds (D-544)', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', class {
      observe() {}
      disconnect() {}
    })
    // Room for two kinds and the one that shows the rest.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(320)
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  const shown = () => screen.getAllByRole('radio').map((radio) => radio.closest('label')?.textContent)

  it('shows as many as fit, in their order', () => {
    render(<TypeLine types={TYPES} value={TYPES[0]?.id ?? null} onChange={() => undefined} />)
    expect(shown()).toEqual(['אפטר', 'מחלה'])
    expect(screen.getByRole('button', { name: t('request.moreTypes') })).toBeTruthy()
  })

  it('opens with the chosen one in sight, where it would have no room', () => {
    render(<TypeLine types={TYPES} value={TYPES[3]?.id ?? null} onChange={() => undefined} />)
    expect(shown()).toEqual(['קורס', 'אפטר'])
  })
})
