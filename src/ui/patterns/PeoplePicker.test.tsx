import { SoldierId, type Soldier } from '@contracts'
import { t } from '@i18n'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PeoplePicker } from './PeoplePicker'

// Test data only (iron rule 4).

const person = (n: number, first_name: string, last_name: string) =>
  ({ id: SoldierId.parse(`00000000-0000-4000-8000-00000000000${String(n)}`), first_name, last_name, nickname: null }) as unknown as Soldier
const DANA = person(1, 'דנה', 'לוי')
const NOAM = person(2, 'נועם', 'לביא')
const IDO = person(3, 'עידו', 'כהן')

function pick(chosen: readonly SoldierId[]) {
  const onChange = vi.fn()
  render(<PeoplePicker ask={t('request.forWhom')} people={[DANA, NOAM, IDO]} chosen={chosen} onChange={onChange} onDone={() => undefined} />)
  return onChange
}

describe('everyone at once (D-544)', () => {
  it('is everyone in sight: a search leaves the rest as they were', () => {
    const onChange = pick([IDO.id])
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'דנה' } })
    fireEvent.click(screen.getByRole('button', { name: t('request.everyone') }))
    expect(onChange).toHaveBeenCalledWith([IDO.id, DANA.id])
  })

  it('clears only those in sight', () => {
    const onChange = pick([DANA.id, IDO.id])
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'דנה' } })
    fireEvent.click(screen.getByRole('button', { name: t('request.clear') }))
    expect(onChange).toHaveBeenCalledWith([IDO.id])
  })
})
