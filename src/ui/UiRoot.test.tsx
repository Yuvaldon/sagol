import { dictionary as he } from '@i18n'
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { UiRoot } from './UiRoot'

// Staging is told apart by its title and its installed icon, and nothing of it takes room on a screen (D-300, D-506).

describe('UiRoot', () => {
  it('shows the staging title, and nothing beside the screen', () => {
    const { container } = render(<UiRoot staging>{he.app.name}</UiRoot>)
    expect(document.title).toBe(he.app.stagingName)
    expect(container.textContent).toBe(he.app.name)
  })

  it('shows the plain title in production', () => {
    render(<UiRoot staging={false}>{he.app.name}</UiRoot>)
    expect(document.title).toBe(he.app.name)
  })
})
