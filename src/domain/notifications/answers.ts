import type { LeaveEvent, Timestamp } from '@contracts'
import { millisecondsUntil } from '../time'

// An answer can be taken back for a few seconds after it is given, with no question before it (D-529). Until they pass it is
// news to nobody, and an answer taken back in time never becomes news: neither it nor the step that took it back.

export interface AnswerHold {
  /** NULL when whoever asks has waited already: only an answer taken back in time is left out. */
  readonly now: Timestamp | null
  /** How long after an answer it may still be taken back unheard. */
  readonly holdMs: number
}

export interface ToldEvents {
  /** The events that are news by now, in the order given. */
  readonly events: LeaveEvent[]
  /** How long until the next answer that waits becomes news; NULL when none waits. */
  readonly waitsMs: number | null
}

export function isAnswer(event: Pick<LeaveEvent, 'event_type'>): boolean {
  return event.event_type === 'approved' || event.event_type === 'rejected'
}

/** `events` hold every step of their leaves around the answers in question. */
export function toldEvents(events: readonly LeaveEvent[], { now, holdMs }: AnswerHold): ToldEvents {
  const unheard = new Set<LeaveEvent['id']>()
  let waitsMs: number | null = null
  for (const answer of events) {
    if (!isAnswer(answer)) continue
    const back = events.find((event) => {
      if (event.event_type !== 'reopened' || event.leave_id !== answer.leave_id || event.actor_id !== answer.actor_id || unheard.has(event.id)) return false
      const after = millisecondsUntil(answer.created_at, event.created_at)
      return event.change_seq > answer.change_seq && after >= 0 && after <= holdMs
    })
    if (back !== undefined) {
      unheard.add(answer.id)
      unheard.add(back.id)
      continue
    }
    const left = now === null ? 0 : holdMs - millisecondsUntil(answer.created_at, now)
    if (left <= 0) continue
    unheard.add(answer.id)
    waitsMs = waitsMs === null ? left : Math.min(waitsMs, left)
  }
  return { events: events.filter((event) => !unheard.has(event.id)), waitsMs }
}
