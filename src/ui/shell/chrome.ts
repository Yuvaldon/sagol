import { SHELL } from '@config'
import type { CalendarDate } from '@contracts'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// What the pages and the floating bar of the shell share (D-455): the bar folds while a page scrolls down and opens
// again when it scrolls up, a tray takes its place while something is selected, and a press on the tab in sight brings the
// page back to its top. The keyboard follows the screen: a page that opens takes it on its heading, and a page that
// closes hands it back to the control that opened it.

/** Days marked on a page for a new request (D-533): the action circle carries them, and asks for them. */
export interface Asking {
  readonly text: string
  readonly onAsk: () => void
  readonly onClear: () => void
}

export interface ShellChrome {
  /** The bar is folded to the place in sight: the page is being read downward (D-530). */
  readonly barFolded: boolean
  /** Days are marked: the bar stays folded to the place in sight, and the action circle widens with them. */
  readonly asking: Asking | null
  readonly ask: (asking: Asking | null) => void
  /** The page is scrolled past its title: a list's title gives way to the centered capsule (§1.5, OI-399). */
  readonly scrolled: boolean
  /** A tray stands in the bar's place. */
  readonly covered: boolean
  /** The page's scrolling element, or NULL when it leaves. */
  readonly bindScroller: (element: HTMLElement | null) => void
  /** The page scrolled to an offset from its top. */
  readonly onScroll: (top: number) => void
  readonly showBar: () => void
  /** The day chosen on the calendar in sight, which a new request is written for (D-536); NULL with none. */
  readonly day: CalendarDate | null
  /** The last of the days marked on it from `day` on (D-560); NULL for that day alone. */
  readonly lastDay: CalendarDate | null
  readonly chooseDay: (day: CalendarDate | null, last?: CalendarDate | null) => void
  /** What is written in the capsule that searches the list in sight (D-541), and whether that list can be searched. */
  readonly query: string
  readonly seek: (query: string) => void
  readonly searched: boolean
  readonly offerSearch: (on: boolean) => void
  /** The page was moved to an offset by the screen, not by the reader: the bar is open, and the next scroll counts from there. */
  readonly settle: (top: number) => void
  readonly cover: (on: boolean) => void
  readonly toTop: () => void
  /** How many times the page was brought back to its start: what was marked on it is let go of each time. */
  readonly returns: number
  /** The page's heading, or NULL when it leaves. */
  readonly bindHeading: (element: HTMLElement | null) => void
  /** Puts the keyboard on the page's heading: where it goes when what held it is gone. */
  readonly focusHeading: () => void
  /** Notes which control opened a page, so the keyboard returns to it when the page closes. */
  readonly rememberOpener: (key: string) => void
  /** Whether the control of this key is the one to return to; asking forgets it. */
  readonly takeOpener: (key: string) => boolean
}

const NONE: ShellChrome = {
  barFolded: false,
  asking: null,
  ask: () => undefined,
  scrolled: false,
  covered: false,
  bindScroller: () => undefined,
  onScroll: () => undefined,
  showBar: () => undefined,
  day: null,
  lastDay: null,
  chooseDay: () => undefined,
  query: '',
  seek: () => undefined,
  searched: false,
  offerSearch: () => undefined,
  settle: () => undefined,
  cover: () => undefined,
  toTop: () => undefined,
  returns: 0,
  bindHeading: () => undefined,
  focusHeading: () => undefined,
  rememberOpener: () => undefined,
  takeOpener: () => false,
}

export const ShellChromeContext = createContext<ShellChrome>(NONE)

export function useShellChrome(): ShellChrome {
  return useContext(ShellChromeContext)
}

export function useShellChromeScope(): ShellChrome {
  const [barFolded, setBarFolded] = useState(false)
  const [asking, setAsking] = useState<Asking | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const [covered, setCovered] = useState(false)
  const [{ day, lastDay }, setDays] = useState<Pick<ShellChrome, 'day' | 'lastDay'>>({ day: null, lastDay: null })
  const chooseDay = useCallback((first: CalendarDate | null, last: CalendarDate | null = null) => {
    setDays((held) => (held.day === first && held.lastDay === last ? held : { day: first, lastDay: last }))
  }, [])
  const [query, seek] = useState('')
  const [searched, offerSearch] = useState(false)
  const scroller = useRef<HTMLElement | null>(null)
  /** Where the page was when the bar last changed, or when it last turned around. */
  const anchor = useRef(0)
  const bindScroller = useCallback((element: HTMLElement | null) => {
    scroller.current = element
    anchor.current = 0
    setBarFolded(false)
    setScrolled(false)
  }, [])
  const onScroll = useCallback((top: number) => {
    setScrolled(top > SHELL.titleCollapsePx)
    const moved = top - anchor.current
    if (Math.abs(moved) < SHELL.barScrollPx) return
    anchor.current = top
    // At the very top the bar is always open, also after an overscroll bounce.
    setBarFolded(moved > 0 && top > SHELL.barScrollPx)
  }, [])
  const showBar = useCallback(() => {
    setBarFolded(false)
  }, [])
  const settle = useCallback((top: number) => {
    anchor.current = top
    setBarFolded(false)
  }, [])
  const [returns, setReturns] = useState(0)
  const toTop = useCallback(() => {
    setReturns((count) => count + 1)
    scroller.current?.scrollTo({ top: 0 })
    setBarFolded(false)
    setScrolled(false)
  }, [])
  const heading = useRef<HTMLElement | null>(null)
  const opener = useRef<string | null>(null)
  const bindHeading = useCallback((element: HTMLElement | null) => {
    heading.current = element
  }, [])
  const focusHeading = useCallback(() => {
    heading.current?.focus()
  }, [])
  const rememberOpener = useCallback((key: string) => {
    opener.current = key
  }, [])
  const takeOpener = useCallback((key: string) => {
    if (opener.current !== key) return false
    opener.current = null
    return true
  }, [])
  return useMemo(
    () => ({ barFolded, asking, ask: setAsking, scrolled, covered, bindScroller, onScroll, showBar, day, lastDay, chooseDay, query, seek, searched, offerSearch, settle, cover: setCovered, toTop, returns, bindHeading, focusHeading, rememberOpener, takeOpener }),
    [barFolded, asking, scrolled, covered, bindScroller, onScroll, showBar, day, lastDay, chooseDay, query, searched, settle, toTop, returns, bindHeading, focusHeading, rememberOpener, takeOpener],
  )
}

/**
 * For the control that opens a page: `remember` before it opens, and the ref returns the keyboard to the control when
 * the page has closed and the control is on screen again.
 */
export function useOpener(key: string): { readonly remember: () => void; readonly ref: (element: HTMLElement | null) => void } {
  const { rememberOpener, takeOpener } = useShellChrome()
  return useMemo(
    () => ({
      remember: () => {
        rememberOpener(key)
      },
      ref: (element: HTMLElement | null) => {
        if (element !== null && takeOpener(key)) element.focus()
      },
    }),
    [key, rememberOpener, takeOpener],
  )
}

/**
 * For the screen a page closes back to: when the control that opened the page is no longer there to take the keyboard
 * (the card left with its last row), the screen's heading takes it, and the note is dropped.
 */
export function useOpenerFallback(key: string): void {
  const { takeOpener, focusHeading } = useShellChrome()
  useEffect(() => {
    if (takeOpener(key)) focusHeading()
  }, [key, takeOpener, focusHeading])
}
