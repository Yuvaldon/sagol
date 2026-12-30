import { MOTION } from '@config'
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { reducedMotion } from '../../patterns/pointer'

// What a list of rows opens in its place (D-517): one row at a time, and beside it whatever holds rows, such as an event
// of several, which stays open around the row. The list says what else moves when one opens or closes: its own scroll, or
// the calendar's day.

export interface RowList {
  readonly open: string | null
  readonly toggle: (id: string, element: HTMLElement | null) => void
  /** An open row left the list, as a request does once it is answered: the list closes as it would by a press. */
  readonly gone: (id: string) => void
  /** Something else of the list opened in its place, or closed (NULL): an event of several, a fold. */
  readonly unfolded: (element: HTMLElement | null) => void
}

export const RowListContext = createContext<RowList>({ open: null, toggle: () => undefined, gone: () => undefined, unfolded: () => undefined })

/** Told once a row that opened, or closed, is on the page and before it is drawn: what it opens is there to be measured. */
export type OnRow = (change: { readonly opened: HTMLElement | null; readonly closed: boolean }) => void

export function useRowList(): RowList {
  return useContext(RowListContext)
}

/** The state of one list; `onRow` hears of every row that opens or closes. */
export function useOpenRow(onRow?: OnRow): RowList {
  const [open, setOpen] = useState<string | null>(null)
  const [change, setChange] = useState<{ readonly opened: HTMLElement | null } | null>(null)
  const latest = useRef(onRow)
  useLayoutEffect(() => {
    latest.current = onRow
  })
  useLayoutEffect(() => {
    if (change !== null) latest.current?.({ opened: change.opened, closed: change.opened === null })
  }, [change])
  const toggle = useCallback(
    (id: string, element: HTMLElement | null) => {
      const opens = open !== id
      setOpen(opens ? id : null)
      setChange({ opened: opens ? element : null })
    },
    [open],
  )
  const held = useRef(open)
  useLayoutEffect(() => {
    held.current = open
  }, [open])
  const gone = useCallback((id: string) => {
    if (held.current !== id) return
    setOpen(null)
    setChange({ opened: null })
  }, [])
  const unfolded = useCallback((element: HTMLElement | null) => {
    setChange({ opened: element })
  }, [])
  return useMemo(() => ({ open, toggle, gone, unfolded }), [open, toggle, gone, unfolded])
}

/** Whether what a row opens is still in sight: it stays while it folds. */
export function useUnfolded(open: boolean): { readonly shown: boolean; readonly folding: boolean } {
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  useEffect(() => {
    if (open || !shown) return undefined
    const timer = setTimeout(
      () => {
        setShown(false)
      },
      reducedMotion() ? 0 : MOTION.drawerMs,
    )
    return () => {
      clearTimeout(timer)
    }
  }, [open, shown])
  return { shown: open || shown, folding: !open }
}
