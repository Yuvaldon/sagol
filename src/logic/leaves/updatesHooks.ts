import type { Leave, LeaveComment, LeaveEvent, LeaveFeedQuery, Result, SoldierPreferences, SoldierPreferencesRecord, Timestamp } from '@contracts'
import { FEATURE_IDS, NOTIFICATIONS } from '@config'
import { addDays, compareInstants, isUnread, startOfDay, toldEvents, unreadCount, updatesFor, type LeaveUpdate } from '@domain'
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { QUERY_KEYS } from '../queries/client'
import { loaded, type Loaded } from '../queries/loaded'
import { unwrap } from '../queries/results'
import { usePorts } from '../runtime/context'
import { useFeature } from '../runtime/features'
import { useMyPreferences, useUpdateMyPreferences } from '../session/preferences'
import { useTimezone, useToday } from '../session/today'
import { useActor, useMyLeaveRows } from './workflowHooks'

// "עדכונים" on שלי (D-352, D-356): what others did on the soldier's own leaves in the window, and what is unread.

export interface MyUpdateLine {
  readonly update: LeaveUpdate
  readonly leave: Leave
  readonly unread: boolean
}

export interface MyUpdates {
  /** Newest first. */
  readonly lines: readonly MyUpdateLine[]
  readonly unread: number
  /** The newest update's time: opening the section marks up to it seen. NULL when there are none. */
  readonly newest: Timestamp | null
}

const NO_LINES: MyUpdates = { lines: [], unread: 0, newest: null }

/** The start of the window: the organization's day `updatesDays` before today. */
function useWindowStart(): Timestamp | null {
  const today = useToday()
  const timezone = useTimezone()
  return today === null || timezone === null ? null : startOfDay(addDays(today, -NOTIFICATIONS.updatesDays), timezone)
}

function useFeed(query: LeaveFeedQuery | null) {
  const { data } = usePorts()
  const events: Loaded<readonly LeaveEvent[]> = loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveEvents, { feed: query }],
      queryFn: (): Promise<readonly LeaveEvent[]> => (query === null ? Promise.resolve([]) : unwrap(data.repositories.leave_events.feed(query))),
      enabled: query !== null,
    }),
  )
  const comments: Loaded<readonly LeaveComment[]> = loaded(
    useQuery({
      queryKey: [...QUERY_KEYS.leaveComments, { feed: query }],
      queryFn: (): Promise<readonly LeaveComment[]> =>
        query === null ? Promise.resolve([]) : unwrap(data.repositories.leave_comments.feed(query)),
      enabled: query !== null,
    }),
  )
  return { events, comments }
}

/** The events that are news by now (D-529): an answer that may still be taken back joins them when its seconds pass. */
function useToldEvents(events: Loaded<readonly LeaveEvent[]>): Loaded<readonly LeaveEvent[]> {
  const { time } = usePorts()
  const [passed, setPassed] = useState(0)
  const { told, waitsMs } = useMemo((): { readonly told: Loaded<readonly LeaveEvent[]>; readonly waitsMs: number | null; readonly passed: number } => {
    if (events.status !== 'ready') return { told: events, waitsMs: null, passed }
    const news = toldEvents(events.value, { now: time.now(), holdMs: NOTIFICATIONS.answerHoldMs })
    return { told: { status: 'ready', value: news.events }, waitsMs: news.waitsMs, passed }
  }, [events, time, passed])
  useEffect(() => {
    if (waitsMs === null) return undefined
    const timer = setTimeout(() => {
      setPassed((count) => count + 1)
    }, waitsMs)
    return () => {
      clearTimeout(timer)
    }
  }, [waitsMs, passed])
  return told
}

/** The actor's updates; NULL when the actor is not linked. A comment is none where comments are out of sight (D-526). */
export function useMyUpdates(): Loaded<MyUpdates> | null {
  const written = useFeature(FEATURE_IDS.leaveComments)
  const actor = useActor()
  const since = useWindowStart()
  const soldierId = actor?.soldier_id ?? null
  const query = useMemo(() => (soldierId === null || since === null ? null : { soldier_id: soldierId, since }), [soldierId, since])
  const leaves = useMyLeaveRows()
  const { events: steps, comments } = useFeed(query)
  const events = useToldEvents(steps)
  const preferences = useMyPreferences()
  return useMemo((): Loaded<MyUpdates> | null => {
    if (soldierId === null) return null
    if (query === null) return { status: 'loading' }
    if (leaves.status !== 'ready') return leaves
    if (events.status !== 'ready') return events
    if (comments.status !== 'ready') return comments
    if (preferences.status !== 'ready') return preferences
    const byId = new Map(leaves.value.map((leave) => [leave.id, leave]))
    const updates = updatesFor(soldierId, { leaves: leaves.value, events: events.value, comments: written ? comments.value : [] }, query.since)
    const seenAt = preferences.value.updates_seen_at
    const lines = updates.flatMap((update): MyUpdateLine[] => {
      const leave = byId.get(update.leave_id)
      return leave === undefined ? [] : [{ update, leave, unread: isUnread(update, seenAt) }]
    })
    if (lines.length === 0) return { status: 'ready', value: NO_LINES }
    // The newest is of the lines shown, as the count is: an update with no line is never marked seen.
    return {
      status: 'ready',
      value: { lines, unread: unreadCount(lines.map((line) => line.update), seenAt), newest: lines[0]?.update.created_at ?? null },
    }
  }, [soldierId, query, leaves, events, comments, preferences, written])
}

/**
 * Marks the updates up to `newest` seen (D-352). The change is a function of the stored row, so a save that met another
 * device's save is computed once more over the row read afresh, by the save itself (D-388); a time that is not newer
 * than the stored one saves nothing.
 */
export function useMarkUpdatesSeen(): (newest: Timestamp) => Promise<Result<SoldierPreferencesRecord> | null> {
  const preferences = useMyPreferences()
  const save = useUpdateMyPreferences()
  const seenAt = preferences.status === 'ready' ? preferences.value.updates_seen_at : null
  const ready = preferences.status === 'ready'
  const { run } = save
  return useCallback(
    async (newest) => {
      if (!ready || (seenAt !== null && compareInstants(newest, seenAt) <= 0)) return null
      // Over the row as stored: a later time another device saved stays.
      const later = (stored: SoldierPreferences) => ({
        updates_seen_at: stored.updates_seen_at !== null && compareInstants(newest, stored.updates_seen_at) <= 0 ? stored.updates_seen_at : newest,
      })
      return run(later)
    },
    [ready, seenAt, run],
  )
}

/**
 * The updates once they are in sight: opening them marks up to the newest one seen, and what was unread when they opened
 * stays new until they close (D-352). The marking never reports a failure.
 */
export function useReadUpdates({ lines, newest }: Pick<MyUpdates, 'lines' | 'newest'>): (line: MyUpdateLine) => boolean {
  const mark = useMarkUpdatesSeen()
  const [unread] = useState<ReadonlySet<string>>(() => new Set(lines.filter((line) => line.unread).map((line) => line.update.id)))
  const marked = useRef(false)
  useEffect(() => {
    if (marked.current || newest === null || unread.size === 0) return
    marked.current = true
    void mark(newest)
  }, [mark, newest, unread])
  return useCallback((line) => line.unread || unread.has(line.update.id), [unread])
}
