import { DEVICE_KEYS, LIST_PLACE_KEY, ROUTES, ViewId } from '@config'
import type { CalendarDate, Leave, LeaveId } from '@contracts'
import { addDays, daysBetween } from '@domain'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'
import { useDeviceChoice } from '../device/hooks'
import { useToday } from '../session/today'
import type { LeaveDates } from '../timeline/editing'
import { ASIDE_PARAMS, WorkspaceSearch, useWorkspaceSearch } from './search'

// From a request in its list to its place on the board (D-587): the board opens in the view it was last seen in, on everyone,
// on the request and its soldier. It is an entry of its own in the history, so the phone's back returns to the list, where the
// request is open as it was. What was set on the board waits beside it, and is back once the board is opened any other way.

declare module '@tanstack/history' {
  interface HistoryState {
    readonly [LIST_PLACE_KEY]?: ListPlace
  }
}

/** Where a list stood as the board was opened from it. */
export interface ListPlace {
  /** How far under the top of the page the open row stood, in pixels. */
  readonly at: number
  /** What the list was searched for. */
  readonly query: string
}

export type BoardJump = NonNullable<WorkspaceSearch['jump']>
type JumpLeave = Pick<Leave, 'id' | 'soldier_id' | 'start_date' | 'end_date' | 'asked_change'>

const noneAside = (): Partial<WorkspaceSearch> => Object.fromEntries(ASIDE_PARAMS.map((param) => [param, undefined]))

/** What the board's address becomes on a request. `last` is the view the board was last seen in on this device. */
export function jumpChange(search: WorkspaceSearch, leave: JumpLeave, today: CalendarDate | null, last: ViewId | null): Partial<WorkspaceSearch> {
  const held = search.jump?.aside ?? search
  const aside: BoardJump['aside'] = Object.fromEntries(ASIDE_PARAMS.flatMap((param) => (held[param] === undefined ? [] : [[param, held[param]]])))
  const { id: leave_id, soldier_id, start_date, end_date, asked_change } = leave
  return {
    ...noneAside(),
    tab: undefined,
    page: undefined,
    people: undefined,
    request: undefined,
    view: search.view ?? last ?? undefined,
    day: start_date === today ? undefined : start_date,
    mark: { soldier_id },
    jump: { leave_id, soldier_id, start_date, end_date, ...(asked_change === null ? {} : { asked: asked_change }), aside },
  }
}

/** What leaving the request writes: what was set on the board is back. Nothing where the board is on none. */
export function leftJump({ jump }: WorkspaceSearch): Partial<WorkspaceSearch> {
  return jump === undefined ? {} : { ...noneAside(), ...jump.aside, jump: undefined }
}

const lengthOf = ({ start_date, end_date }: LeaveDates) => daysBetween(start_date, end_date) + 1

/**
 * The first of `count` days in sight, with the request in the middle of them. Days that are asked for instead are in sight with
 * those that stand, or alone where both have no room; what is longer than the days in sight starts with them.
 */
export function jumpLead({ start_date, end_date, asked }: BoardJump, count: number): CalendarDate {
  const own = { start_date, end_date }
  const wanted = asked ?? own
  const both = { start_date: start_date < wanted.start_date ? start_date : wanted.start_date, end_date: end_date > wanted.end_date ? end_date : wanted.end_date }
  const shown = lengthOf(both) <= count ? both : wanted
  return addDays(shown.start_date, -Math.max(0, Math.floor((count - lengthOf(shown)) / 2)))
}

/** The request the board is on; NULL with none. */
export function useBoardJump(): BoardJump | null {
  return useWorkspaceSearch().jump ?? null
}

/** The view the board was last seen in on this device. */
function useLastView() {
  const { value, set } = useDeviceChoice(DEVICE_KEYS.boardView)
  const parsed = ViewId.safeParse(value)
  return { last: parsed.success ? parsed.data : null, keep: set }
}

/** Keeps the view that is in sight as the last one; NULL while none is. */
export function useKeepView(view: ViewId | null): void {
  const { last, keep } = useLastView()
  useEffect(() => {
    if (view !== null && view !== last) keep(view)
  }, [view, last, keep])
}

/** Opens the board on a request, from its row in the list, which the way back finds as it stood. */
export function useJumpToBoard(): (leave: JumpLeave, place: ListPlace) => void {
  const navigate = useNavigate()
  const router = useRouter()
  const today = useToday()
  const { last } = useLastView()
  return useCallback(
    (leave, place) => {
      const current = WorkspaceSearch.parse(router.latestLocation.search)
      void navigate({ to: ROUTES.workspace, search: { ...current, request: leave.id }, replace: true, state: (held) => ({ ...held, [LIST_PLACE_KEY]: place }) })
      // Two changes of the history in one turn are written as the last of them alone, and the list's own entry must be.
      router.history.flush()
      void navigate({ to: ROUTES.workspace, search: { ...current, ...jumpChange(current, leave, today, last) } })
    },
    [navigate, router, today, last],
  )
}

/** The request the list was left on for the board, and where it stood, as the list comes back; NULL for a list opened any other way. */
export function useListPlace(): (ListPlace & { readonly request: LeaveId }) | null {
  const router = useRouter()
  const { request } = useWorkspaceSearch()
  const [held] = useState(() => {
    const place = router.history.location.state[LIST_PLACE_KEY]
    return request === undefined || place === undefined ? null : { ...place, request }
  })
  return held
}
