import type { Leave } from '@contracts'
import { LeaveId } from '@contracts'
import { describe, expect, it } from 'vitest'
import { noticePage, requestPart } from './noticeTarget'
import type { MyLeaves } from './workflow'

// Where a notification leads (D-523). Test data only.

const id = (n: number) => LeaveId.parse(`00000000-0000-4000-8000-${String(n).padStart(12, '0')}`)
const row = (n: number) => ({ id: id(n) }) as unknown as Leave
const MINE: MyLeaves = { open: [row(1)], waiting: [], current: [], history: [row(2)], all: [row(1), row(2)] }

describe('where a notification leads (D-523)', () => {
  it('is the part of "הבקשות שלי" that holds the leave', () => {
    expect(requestPart(MINE, id(1))).toBe('open')
    expect(requestPart(MINE, id(2))).toBe('history')
    expect(noticePage(MINE, id(2))).toBe('my_requests')
  })

  it('is "הסבב שלי" for a leave no list of requests holds', () => {
    expect(requestPart(MINE, id(3))).toBeNull()
    expect(requestPart(MINE, null)).toBeNull()
    expect(noticePage(MINE, id(3))).toBe('rotation')
  })
})
