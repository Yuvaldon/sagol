import { t } from '@i18n'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DayOfAll } from './DayOfAll'

const source = { today: '2026-11-11', stored: new Map(), actionsOf: () => null } as never

describe('everyone’s day (D-536)', () => {
  it('says that there is nothing on it only once it was read', () => {
    const day = (read: boolean) => <DayOfAll read={read} day="2026-11-18" today="2026-11-11" events={[]} people={[]} source={source} soldierOf={() => null} />
    const { rerender } = render(day(false))
    expect(screen.queryByText(t('screens.noEvents'))).toBeNull()
    rerender(day(true))
    expect(screen.getByText(t('screens.noEvents'))).toBeTruthy()
  })
})
