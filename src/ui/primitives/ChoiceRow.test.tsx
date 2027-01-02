import { t } from '@i18n'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { ChoiceRow } from './ChoiceRow'

const names = ['אורי', 'בני', 'גיל', 'דנה', 'הדר', 'ורד', 'זיו', 'חן', 'טל']
const option = (name: string) => ({ key: name, value: name, label: { text: name } })

function Row({ of }: { readonly of: readonly string[] }) {
  const [value, setValue] = useState(names[0])
  return <ChoiceRow labelKey="messages.to" name="to" value={value} options={of.map(option)} onChange={setValue} error={null} searchKey="request.search" />
}

const open = () => {
  fireEvent.click(screen.getByRole('button'))
}

describe('a choice that opens in its own place (D-547)', () => {
  it('closes on a press, also on the one that is chosen', () => {
    render(<Row of={names.slice(0, 3)} />)
    open()
    fireEvent.click(screen.getByRole('radio', { name: names[0] ?? '' }))
    expect(screen.queryByRole('radio')).toBeNull()
    open()
    fireEvent.click(screen.getByRole('radio', { name: names[1] ?? '' }))
    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.getByRole('button').textContent).toContain(names[1])
  })

  it('stays open while the arrows pass over it', () => {
    render(<Row of={names.slice(0, 3)} />)
    open()
    const first = screen.getByRole('radio', { name: names[0] ?? '' })
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowDown' })
    expect(screen.getByRole<HTMLInputElement>('radio', { name: names[1] ?? '' }).checked).toBe(true)
  })

  it('searches a long list only', () => {
    const { unmount } = render(<Row of={names.slice(0, 3)} />)
    open()
    expect(screen.queryByRole('searchbox')).toBeNull()
    unmount()
    render(<Row of={names} />)
    open()
    fireEvent.change(screen.getByRole('searchbox', { name: t('request.search') }), { target: { value: 'דנ' } })
    expect(screen.getAllByRole('radio')).toHaveLength(1)
  })
})
