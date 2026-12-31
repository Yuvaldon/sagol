import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useWrittenRequestsScope } from './written'

const REQUEST = { reason: 'חתונה', leave_type_id: null }
const DAYS = { start_date: '2026-11-17', end_date: '2026-11-18' }

describe('what was written of a request before its form was asked for (D-536)', () => {
  it('goes on in the form of the same days, and in no other', () => {
    const { result } = renderHook(() => useWrittenRequestsScope())
    result.current.hold({ days: DAYS, request: REQUEST })
    expect(result.current.of(DAYS)).toEqual(REQUEST)
    expect(result.current.of({ ...DAYS, end_date: '2026-11-19' })).toBeNull()
    expect(result.current.of(null)).toBeNull()
  })

  it('is let go when a form is opened from anywhere else', () => {
    const { result } = renderHook(() => useWrittenRequestsScope())
    result.current.hold({ days: DAYS, request: REQUEST })
    result.current.hold(null)
    expect(result.current.of(DAYS)).toBeNull()
  })
})
