import { t } from '@i18n'
import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DrawerFrame } from './DrawerFrame'
import { EntityForm } from './EntityForm'

// What a drawer lends to the form in it (D-545): its title, and its foot for the one main action.

// Whether a phone's sheets float is the product's setting, and nothing here depends on it.
vi.mock('./floats', () => ({ useFloats: () => true }))

const nothing = () => undefined

function form(onSubmit: () => void = nothing, onCancel: () => void = nothing, closes = false) {
  return (
    <EntityForm closes={closes} titleKey="tags.newTitle" submitKey="common.create" isPending={false} failure={null} onSubmit={onSubmit} onCancel={onCancel}>
      {null}
    </EntityForm>
  )
}

afterEach(cleanup)

describe('a form in a drawer', () => {
  it('has one action, outside what scrolls, and it sends the form', () => {
    const sent = vi.fn()
    render(
      <DrawerFrame title={t('tags.title')} onClose={nothing}>
        {form(sent)}
      </DrawerFrame>,
    )
    expect(screen.queryByRole('button', { name: t('common.cancel') })).toBeNull()
    const action = screen.getByRole('button', { name: t('common.create') })
    expect(action.closest('form')).toBeNull()
    action.click()
    expect(sent).toHaveBeenCalledOnce()
  })

  it('names the drawer while it is there, and only once', () => {
    const shown = render(
      <DrawerFrame title={t('tags.title')} onClose={nothing}>
        {form()}
      </DrawerFrame>,
    )
    expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual([t('tags.newTitle')])
    shown.rerender(
      <DrawerFrame title={t('tags.title')} onClose={nothing}>
        {null}
      </DrawerFrame>,
    )
    expect(screen.getByRole('heading').textContent).toBe(t('tags.title'))
  })

  it('leads back to what it was opened from, and not where leaving it closes the drawer', () => {
    const back = vi.fn()
    const shown = render(
      <DrawerFrame title={t('tags.title')} onClose={nothing}>
        {form(nothing, back)}
      </DrawerFrame>,
    )
    screen.getByRole('button', { name: t('common.back') }).click()
    expect(back).toHaveBeenCalledOnce()
    shown.rerender(
      <DrawerFrame title={t('tags.title')} onClose={nothing}>
        {form(nothing, back, true)}
      </DrawerFrame>,
    )
    expect(screen.queryByRole('button', { name: t('common.back') })).toBeNull()
  })

  it('keeps its title and its two buttons where there is no drawer', () => {
    const { container } = render(form())
    expect(within(container).getByRole('heading').textContent).toBe(t('tags.newTitle'))
    expect(within(container).getAllByRole('button')).toHaveLength(2)
  })
})
