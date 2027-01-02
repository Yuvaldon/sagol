import { SoldierId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { recipientsOf } from './announcements'

// Whom a message is sent to (D-585). Test data only (iron rule 4).

const [A, B, C] = [1, 2, 3].map((n) => SoldierId.parse(`00000000-0000-4000-8000-00000000000${String(n)}`)) as [SoldierId, SoldierId, SoldierId]

describe('whom a message is sent to (D-585)', () => {
  it('is everyone when everyone was chosen, so who joins the unit tomorrow is told too', () => {
    expect(recipientsOf([C, A, B], [A, B, C])).toEqual({ soldier_id: null, soldier_ids: null })
  })

  it('names one, or several', () => {
    expect(recipientsOf([B], [A, B, C])).toEqual({ soldier_id: B, soldier_ids: null })
    expect(recipientsOf([B, A], [A, B, C])).toEqual({ soldier_id: null, soldier_ids: [B, A] })
  })

  it('names the one person there is, and nobody for nobody', () => {
    expect(recipientsOf([A], [A])).toEqual({ soldier_id: A, soldier_ids: null })
    expect(recipientsOf([], [A, B])).toBeNull()
    expect(recipientsOf([], [])).toBeNull()
  })
})
