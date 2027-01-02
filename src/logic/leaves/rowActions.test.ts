import { describe, expect, it } from 'vitest'
import { cancelKindOf, decides, rowActions, type RowActionsInput, whileUnsent } from './rowActions'

const ALL = { approve: true, approveChange: true, reject: true, takeBack: true, cancel: true, edit: true }
const NONE = { approve: false, approveChange: false, reject: false, takeBack: false, cancel: false, edit: false }
const input = (overrides: Partial<RowActionsInput>): RowActionsInput => ({ waiting: true, own: false, round: false, move: null, change: { may: false, asked: false }, note: false, may: NONE, ...overrides })

describe('what a row of a leave offers (D-517)', () => {
  it('offers who decides on a request the two answers, and nothing else', () => {
    expect(rowActions(input({ may: ALL }))).toEqual(['approve', 'decline'])
    expect(rowActions(input({ may: { ...ALL, reject: false } }))).toEqual(['approve'])
  })

  it('offers who asked, and cannot decide, to change the request or take it back', () => {
    expect(rowActions(input({ own: true, may: { ...NONE, cancel: true, edit: true } }))).toEqual(['edit', 'withdraw'])
  })

  it('offers who may approve their own request both', () => {
    expect(rowActions(input({ own: true, may: ALL }))).toEqual(['approve', 'decline', 'edit', 'withdraw'])
  })

  it('offers an approved leave its change and its cancelling, by the permission for each', () => {
    expect(rowActions(input({ waiting: false, may: { ...NONE, cancel: true, edit: true } }))).toEqual(['edit', 'cancel'])
    expect(rowActions(input({ waiting: false, may: { ...NONE, edit: true } }))).toEqual(['edit'])
  })

  it('offers nothing to who may do nothing', () => {
    expect(rowActions(input({}))).toEqual([])
    expect(rowActions(input({ waiting: false }))).toEqual([])
  })

  it('answers a waiting move of the round by the move or by its first dates, and never declines it (D-481)', () => {
    expect(rowActions(input({ round: true, move: 'moved', may: ALL }))).toEqual(['approveMove', 'keepDates'])
    expect(rowActions(input({ round: true, move: 'moved', may: { ...ALL, edit: false } }))).toEqual(['approveMove'])
  })

  it('does not decline a waiting leave of the round before it is known whether it moved', () => {
    expect(rowActions(input({ round: true, move: null, may: ALL }))).toEqual(['approve'])
    expect(rowActions(input({ round: true, move: 'still', may: ALL }))).toEqual(['approve', 'decline'])
  })

  it('declines with a question first only for who could not take it back (D-529)', () => {
    expect(rowActions(input({ may: { ...ALL, takeBack: false } }))).toEqual(['approve', 'declineAsked'])
    expect(decides(['declineAsked'])).toBe(true)
  })

  it('offers who declined a request the note to themself, last (D-534)', () => {
    expect(rowActions(input({ waiting: false, note: true }))).toEqual(['note'])
    expect(decides(['note'])).toBe(false)
  })

  it('changes a leave of the round by asking to move it', () => {
    expect(rowActions(input({ waiting: false, round: true, may: { ...NONE, edit: true, cancel: true } }))).toEqual(['askMove', 'cancel'])
  })

  it('offers a soldier to ask for other days on their own approved leave, and to ask otherwise or take it back (D-557)', () => {
    const mine = { waiting: false, own: true }
    expect(rowActions(input({ ...mine, change: { may: true, asked: false } }))).toEqual(['askChange'])
    expect(rowActions(input({ ...mine, change: { may: true, asked: true } }))).toEqual(['askChange', 'withdrawChange'])
  })

  it('offers who may change the leave its change, with nothing to ask for (D-557)', () => {
    expect(rowActions(input({ waiting: false, own: true, change: { may: true, asked: false }, may: { ...NONE, edit: true } }))).toEqual(['edit'])
  })

  it('offers who decides the two answers to a change that was asked for, and nothing else (D-557)', () => {
    expect(rowActions(input({ waiting: false, change: { may: false, asked: true }, may: ALL }))).toEqual(['approveChange', 'declineChange'])
    expect(rowActions(input({ waiting: false, change: { may: false, asked: true } }))).toEqual([])
    expect(decides(['approveChange', 'declineChange'])).toBe(true)
  })

  it('is decided on only where an answer is offered', () => {
    expect(decides(['approve', 'decline'])).toBe(true)
    expect(decides(['approveMove'])).toBe(true)
    expect(decides(['edit', 'withdraw'])).toBe(false)
  })
})

describe('a leave that still waits on the phone to be sent (D-579)', () => {
  it('may be answered or taken back while it is a request, and offers nothing once it was answered', () => {
    expect(whileUnsent(['approve', 'decline', 'edit', 'cancel'], { waiting: true, made: false })).toEqual(['approve', 'decline', 'cancel'])
    expect(whileUnsent(['note', 'cancel'], { waiting: false, made: false })).toEqual([])
  })

  it('may always be taken back when it was entered here, also as approved (D-589): the server never heard of it', () => {
    expect(whileUnsent(['edit', 'cancel'], { waiting: false, made: true })).toEqual(['cancel'])
    expect(whileUnsent([], { waiting: false, made: true })).toEqual(['cancel'])
  })
})

describe('cancelKindOf', () => {
  it('takes back a request that waits, and cancels a leave that was approved', () => {
    expect(cancelKindOf({ status: 'pending' })).toBe('withdraw')
    expect(cancelKindOf({ status: 'approved' })).toBe('cancel')
  })
})
