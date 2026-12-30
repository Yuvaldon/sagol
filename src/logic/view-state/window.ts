import { BOARD, DATE_WINDOW, DEFAULT_RANGE_KIND, FIRST_DAY_OF_WEEK, WEEK_SPANS, type RangeKind, type ViewId } from '@config'
import type { CalendarDate, Deployment, DeploymentId, Unit, UnitId } from '@contracts'
import {
  addDays,
  addMonths,
  ancestorsOf,
  buildUnitTree,
  compareDates,
  daysBetween,
  descendantsOf,
  eachDay,
  endOfMonth,
  startOfMonth,
  startOfWeek,
} from '@domain'
import { useCallback, useMemo } from 'react'
import { isDeploymentActive, liveDeployments } from '../deployments/deployments'
import { useDeployments } from '../deployments/hooks'
import { useUnits } from '../units/hooks'
import { useToday } from '../session/today'
import { filterUnitOf } from './filter'
import { useChangeSearch, useWorkspaceSearch } from './search'

// The date window of the views (D-103, D-211, D-217). Its kind lives in the URL: a day, a week, a month or a whole
// rotation, anchored on `from`; without `from` a day, a week or a month holds the board's selected day (`day`, D-480),
// and without a selected day holds today and follows the clock. An older link's `from`..`to` with no kind is a free
// window. A URL with none of them opens on the rotation of the mode (D-222): the one that runs today, else the next one,
// else the latest ended one not closed yet; in routine, today's week. The board's views set their own range (D-480): the
// calendar its month, the movements the days around their anchor, a phone's timeline a week until a range is chosen.
// Pure parts first, then the hooks.

/** A window's kind: one the range picker offers, or a free window from an older link. */
export type WindowKind = RangeKind | 'custom'

export interface DateWindow {
  readonly kind: WindowKind
  readonly from: CalendarDate
  readonly to: CalendarDate
  /** Every day of the window, in order. */
  readonly days: readonly CalendarDate[]
  /** The rotation a `rotation` window shows. NULL otherwise. */
  readonly rotationId: DeploymentId | null
  /** True when the URL holds no anchor and no selected day, so the window moves with today. */
  readonly followsToday: boolean
  readonly holdsToday: boolean
}

/** What a rotation window reads of a deployment. */
export type RotationSpan = Pick<Deployment, 'id' | 'start_date' | 'end_date' | 'closed_at'>

export interface WindowParams {
  /** The board's selected day (D-480): the anchor when `from` names none. */
  readonly day?: CalendarDate | undefined
  readonly from?: CalendarDate | undefined
  readonly to?: CalendarDate | undefined
  readonly range?: RangeKind | undefined
  readonly rotation?: DeploymentId | undefined
}

/**
 * A free pair, from an older link or the picker's "טווח אחר" (D-211, D-339), or NULL when it is missing a side, inverted
 * or longer than `DATE_WINDOW.maxDays`.
 */
export function customSpan({ from, to }: Pick<WindowParams, 'from' | 'to'>): { from: CalendarDate; to: CalendarDate } | null {
  if (from === undefined || to === undefined) return null
  const span = daysBetween(from, to) + 1
  return span >= 1 && span <= DATE_WINDOW.maxDays ? { from, to } : null
}

/** A rotation's days, its first `maxDays` when it is longer or has no end yet (D-211). */
export function rotationDays(rotation: Pick<RotationSpan, 'start_date' | 'end_date'>): { from: CalendarDate; to: CalendarDate } {
  const cap = addDays(rotation.start_date, DATE_WINDOW.maxDays - 1)
  const end = rotation.end_date === null || compareDates(rotation.end_date, cap) > 0 ? cap : rotation.end_date
  return { from: rotation.start_date, to: end }
}

function spanOf(kind: Exclude<RangeKind, 'rotation'>, anchor: CalendarDate): { from: CalendarDate; to: CalendarDate } {
  switch (kind) {
    case 'day':
      return { from: anchor, to: anchor }
    case 'week':
    case 'two_weeks':
    case 'four_weeks': {
      // A span of weeks starts on the anchor's week, as a week does (D-383).
      const from = startOfWeek(anchor, FIRST_DAY_OF_WEEK)
      return { from, to: addDays(from, WEEK_SPANS[kind] * DATE_WINDOW.days - 1) }
    }
    case 'month':
      return { from: startOfMonth(anchor), to: endOfMonth(anchor) }
  }
}

function windowOf(
  kind: WindowKind,
  span: { from: CalendarDate; to: CalendarDate },
  today: CalendarDate,
  followsToday: boolean,
  rotationId: DeploymentId | null = null,
): DateWindow {
  return {
    kind,
    ...span,
    days: eachDay({ start_date: span.from, end_date: span.to }),
    rotationId,
    followsToday,
    holdsToday: daysBetween(span.from, today) >= 0 && daysBetween(today, span.to) >= 0,
  }
}

/** A free window over some days (D-339): what a view that holds its own days reads. */
export function freeWindow(span: { readonly from: CalendarDate; readonly to: CalendarDate }, today: CalendarDate): DateWindow {
  return windowOf('custom', { from: span.from, to: span.to }, today, false)
}

// Track A's V22 reads a date against the rotation in scope with `rotationOn` and `scopeRotation`.

/** The first rotation, by start, whose dates hold `date`; NULL when none does. */
export function rotationOn<Rotation extends Pick<Deployment, 'start_date' | 'end_date'>>(
  rotations: readonly Rotation[],
  date: CalendarDate,
): Rotation | null {
  return rotations.find((rotation) => isDeploymentActive(rotation, date)) ?? null
}

/**
 * The workspace's mode (D-217, D-257, D-222): of the rotations not closed, the one that runs today, else the next one
 * to start, else the latest one that has ended. A closed rotation is history, even on the last day its close gave it
 * (D-258). NULL is routine. `rotations` are by start.
 */
export function scopeRotation<Rotation extends Pick<Deployment, 'start_date' | 'end_date' | 'closed_at'>>(
  rotations: readonly Rotation[],
  today: CalendarDate,
): Rotation | null {
  const open = rotations.filter((rotation) => rotation.closed_at === null)
  return (
    rotationOn(open, today) ??
    open.find((rotation) => compareDates(rotation.start_date, today) > 0) ??
    open.findLast((rotation) => rotation.end_date !== null && compareDates(rotation.end_date, today) < 0) ??
    null
  )
}

/** Whether a URL names no window at all, so the workspace opens on its rotation (D-217). */
function isBareWindow(params: WindowParams): boolean {
  return params.range === undefined && params.from === undefined && params.to === undefined
}

/**
 * The window a URL asks for. A rotation the actor does not see, or one that is gone, falls back to the week of the
 * anchor, so a link never breaks the workspace (D-023). `rotations` are the live ones in scope, by start.
 */
export function dateWindowOf(params: WindowParams, today: CalendarDate, rotations: readonly RotationSpan[] = []): DateWindow {
  if (params.range === 'rotation') {
    const rotation = rotations.find((candidate) => candidate.id === params.rotation)
    if (rotation !== undefined) return windowOf('rotation', rotationDays(rotation), today, false, rotation.id)
  }
  if (isBareWindow(params)) {
    const rotation = scopeRotation(rotations, today)
    if (rotation !== null) return windowOf('rotation', rotationDays(rotation), today, false, rotation.id)
  }
  if (params.range === undefined) {
    const linked = customSpan(params)
    if (linked !== null) return windowOf('custom', linked, today, false)
  }
  const kind = params.range === undefined || params.range === 'rotation' ? DEFAULT_RANGE_KIND : params.range
  return windowOf(kind, spanOf(kind, params.from ?? params.day ?? today), today, params.from === undefined && params.day === undefined)
}

/** The weeks a month of the calendar shows: from the week of its first day to the week of its last (D-480). */
export function monthGridSpan(anchor: CalendarDate): { from: CalendarDate; to: CalendarDate } {
  const from = startOfWeek(startOfMonth(anchor), FIRST_DAY_OF_WEEK)
  const to = addDays(startOfWeek(endOfMonth(anchor), FIRST_DAY_OF_WEEK), DATE_WINDOW.days - 1)
  return { from, to }
}

/** The movements' days (D-480): `before` days before the anchor and `after` after it, within `DATE_WINDOW.maxDays`. */
export function movementsSpan(anchor: CalendarDate, before: number, after: number): { from: CalendarDate; to: CalendarDate } {
  const back = Math.min(before, DATE_WINDOW.maxDays - 1)
  const ahead = Math.min(after, DATE_WINDOW.maxDays - 1 - back)
  return { from: addDays(anchor, -back), to: addDays(anchor, ahead) }
}

/** How far the movements reach at first, before a scroll to either end adds more (D-480). */
export const FIRST_MOVEMENTS = { before: BOARD.movements.before, after: BOARD.movements.after } as const

/**
 * The window a view of the board shows (D-480). The calendar shows the weeks of the selected day's month; the movements
 * the days around the selected day, `reach` days each way; the timeline and the table the URL's window, except that a
 * phone with no range named shows the selected day's week, not the rotation (the handoff's board spec, §3).
 */
export function boardWindowOf(
  view: ViewId,
  params: WindowParams,
  today: CalendarDate,
  rotations: readonly RotationSpan[],
  phone: boolean,
  reach: { readonly before: number; readonly after: number } = FIRST_MOVEMENTS,
): DateWindow {
  const anchor = params.day ?? today
  const follows = params.day === undefined
  switch (view) {
    case 'calendar':
      return windowOf('month', monthGridSpan(anchor), today, follows)
    case 'list':
      return windowOf('custom', movementsSpan(anchor, reach.before, reach.after), today, follows)
    case 'timeline':
    case 'table':
      return phone && isBareWindow(params) ? windowOf('week', spanOf('week', anchor), today, follows) : dateWindowOf(params, today, rotations)
  }
}

/** The window moved by its own length, back (-1) or forward (1). */
export function shiftedWindow(window: Pick<DateWindow, 'from' | 'to'>, step: -1 | 1): { from: CalendarDate; to: CalendarDate } {
  const length = (daysBetween(window.from, window.to) + 1) * step
  return { from: addDays(window.from, length), to: addDays(window.to, length) }
}

/** The anchor one step away for a day, a span of weeks or a month (D-211, D-383). */
export function shiftedAnchor(kind: Exclude<RangeKind, 'rotation'>, from: CalendarDate, step: -1 | 1): CalendarDate {
  switch (kind) {
    case 'day':
      return addDays(from, step)
    case 'week':
    case 'two_weeks':
    case 'four_weeks':
      return addDays(from, WEEK_SPANS[kind] * DATE_WINDOW.days * step)
    case 'month':
      return addMonths(startOfMonth(from), step)
  }
}

/**
 * The live rotations of the selected unit, of the units above it and of those below it, by start (D-211): what the
 * soldiers in view take part in. With the whole organization in view, every live rotation.
 */
export function scopeRotations(
  deployments: readonly Deployment[],
  units: readonly Pick<Unit, 'id' | 'parent_id' | 'unit_level_id'>[],
  scopeUnitId: UnitId | null,
): Deployment[] {
  const live = liveDeployments(deployments)
  const related =
    scopeUnitId === null
      ? null
      : (() => {
          const tree = buildUnitTree(units)
          return new Set<UnitId>([scopeUnitId, ...ancestorsOf(tree, scopeUnitId), ...descendantsOf(tree, scopeUnitId)])
        })()
  return live
    .filter((deployment) => related === null || related.has(deployment.unit_id))
    .sort((a, b) => compareDates(a.start_date, b.start_date) || a.name.localeCompare(b.name))
}

/** The rotations the range picker offers: those running or still to come, and those ended but not closed (D-211, D-222). */
export function pickableRotations(rotations: readonly Deployment[], today: CalendarDate): Deployment[] {
  return rotations.filter(
    (rotation) => rotation.closed_at === null || rotation.end_date === null || compareDates(rotation.end_date, today) >= 0,
  )
}

export interface DateWindowState {
  /** NULL until today is known: no organization yet, or no `organization:view`; or while a rotation loads. */
  readonly window: DateWindow | null
  readonly today: CalendarDate | null
  /** The live rotations in scope, by start (D-211). */
  readonly rotations: readonly Deployment[]
  /** False while the rotations load: until then `rotations` is empty. */
  readonly rotationsReady: boolean
  /** Whether a step back (-1) or forward (1) leads anywhere: a rotation window stops at the first and last. */
  canShift(step: -1 | 1): boolean
  shift(step: -1 | 1): void
  /** Today: the same kind on today, or the rotation that runs today, else this week (D-211). */
  goToToday(): void
  /** Another kind on the same days: a rotation by its id (D-211). */
  setRange(kind: Exclude<RangeKind, 'rotation'>): void
  showRotation(rotationId: DeploymentId): void
  /** A free window from `from` to `to`, both included (D-339). False, changing nothing, when `customSpan` refuses it. */
  showCustom(from: CalendarDate, to: CalendarDate): boolean
}

const NO_ROTATIONS: readonly Deployment[] = []

export function useDateWindow(): DateWindowState {
  const search = useWorkspaceSearch()
  const change = useChangeSearch()
  const today = useToday()
  const deployments = useDeployments()
  const units = useUnits()
  const { from, to, range, rotation, filter, day } = search
  const scope = filterUnitOf(filter ?? null)
  const scopeUnitId = scope.kind === 'unit' ? scope.unitId : null
  const rotations = useMemo(
    () =>
      deployments.status === 'ready' && units.status === 'ready'
        ? scopeRotations(deployments.value, units.value, scopeUnitId)
        : NO_ROTATIONS,
    [deployments, units, scopeUnitId],
  )
  // A rotation link, and a bare one that opens on the rotation, wait for the rotations, so they do not show a week first.
  const rotationsReady = deployments.status !== 'loading' && units.status !== 'loading'
  const waiting = (range === 'rotation' || isBareWindow({ from, to, range })) && !rotationsReady
  const window = useMemo(
    () => (today === null || waiting ? null : dateWindowOf({ from, to, range, rotation, day }, today, rotations)),
    [from, to, range, rotation, day, today, rotations, waiting],
  )
  const rotationIndex = window?.kind === 'rotation' ? rotations.findIndex((candidate) => candidate.id === window.rotationId) : -1

  const canShift = useCallback(
    (step: -1 | 1) => {
      if (window === null) return false
      if (window.kind !== 'rotation') return true
      return rotations[rotationIndex + step] !== undefined
    },
    [window, rotations, rotationIndex],
  )
  const shift = useCallback(
    (step: -1 | 1) => {
      if (window === null) return
      if (window.kind === 'custom') {
        change(shiftedWindow(window, step))
        return
      }
      if (window.kind === 'rotation') {
        const next = rotations[rotationIndex + step]
        if (next !== undefined) change({ rotation: next.id })
        return
      }
      // The kind is written back, so a rotation that fell out of scope leaves no stale rotation in the URL, and a bare
      // URL, which opens on the rotation, is never what a day, a week or a month leaves behind (D-217).
      change({
        range: window.kind,
        rotation: undefined,
        from: shiftedAnchor(window.kind, window.from, step),
        to: undefined,
      })
    },
    [change, window, rotations, rotationIndex],
  )
  const goToToday = useCallback(() => {
    if (window?.kind === 'rotation' && today !== null) {
      const running = rotations.find((candidate) => candidate.start_date <= today && (candidate.end_date ?? today) >= today)
      // A rotation past its capped days runs today but cannot show it: today's week then.
      const shown = running !== undefined && running.id === window.rotationId
      change(
        running === undefined || shown
          ? { range: DEFAULT_RANGE_KIND, rotation: undefined, from: undefined, to: undefined, day: undefined }
          : { rotation: running.id, from: undefined, to: undefined, day: undefined },
      )
      return
    }
    change({
      range: window === null || window.kind === 'custom' ? DEFAULT_RANGE_KIND : window.kind,
      rotation: undefined,
      from: undefined,
      to: undefined,
      day: undefined,
    })
  }, [change, window, rotations, today])
  const setRange = useCallback(
    (kind: Exclude<RangeKind, 'rotation'>) => {
      // The new kind holds the window's middle day, or follows today when the window held it: a week across two months
      // becomes the month most of it lies in.
      const anchor =
        window === null || window.holdsToday ? undefined : addDays(window.from, Math.floor(daysBetween(window.from, window.to) / 2))
      change({ range: kind, rotation: undefined, from: anchor, to: undefined })
    },
    [change, window],
  )
  const showRotation = useCallback(
    (rotationId: DeploymentId) => {
      change({ range: 'rotation', rotation: rotationId, from: undefined, to: undefined })
    },
    [change],
  )

  const showCustom = useCallback(
    (nextFrom: CalendarDate, nextTo: CalendarDate) => {
      const span = customSpan({ from: nextFrom, to: nextTo })
      if (span === null) return false
      // No kind: a free pair is the `custom` window of D-211, the same URL an older link holds.
      change({ range: undefined, rotation: undefined, ...span })
      return true
    },
    [change],
  )

  return { window, today, rotations, rotationsReady, canShift, shift, goToToday, setRange, showRotation, showCustom }
}
