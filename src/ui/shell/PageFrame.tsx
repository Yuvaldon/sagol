import { FEATURE_IDS, PANEL_IDS, SHELL } from '@config'
import { useFeature, useMyLeavesAccess, useMyUpdates, usePanel, useShellPlace, useToday } from '@logic'
import { Bell } from 'lucide-react'
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { GlassCircle } from '../kit/Glass'
import { formatDate } from '../patterns/dates'
import { useFloats } from '../patterns/floats'
import { useIsDesktop } from '../patterns/media'
import { useShellChrome } from './chrome'
import { NoticesWindow } from './NoticesWindow'
import { PageMotionContext } from './pageMotion'
import { PageScrollContext } from './pageScroll'

// A page of the shell (D-455): one column on the canvas that scrolls under the floating bar. Once scrolled, its top
// blurs out in a 70 px band. The bell in the top corner of "היום", and of no other page (D-511, S14), opens the
// notifications: an icon alone until the page passes under it, then on glass.

/**
 * The bell (D-488): the notifications drawer, what others did on the soldier's own requests (D-352). For every linked
 * soldier who reads their own leaves, in routine too: an update of the last days still matters there. Absent for anyone
 * else, who has nothing it could hold (D-076).
 */
function UpdatesCircle({ quiet }: { readonly quiet: boolean }) {
  const panel = usePanel()
  const mine = useMyLeavesAccess()
  const updates = useMyUpdates()
  const { openPage } = useShellPlace()
  const floats = useFloats()
  const wide = useIsDesktop()
  const bell = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  if (mine?.view !== true) return null
  return (
    <div ref={bell} className="pointer-events-none absolute end-sm top-sm">
      <GlassCircle
        labelKey="me.notificationsTitle"
        count={updates?.status === 'ready' ? updates.value.unread : 0}
        countKey="myLeaves.updatesUnread"
        quiet={quiet}
        onPress={() => {
          // A page on a phone; on a wide screen a window from the bell (D-523).
          if (!floats) panel.open(PANEL_IDS.notifications)
          else if (wide) setOpen(true)
          else openPage('notifications')
        }}
      >
        <Bell aria-hidden size={SHELL.cornerIconPx} />
      </GlassCircle>
      {floats && wide ? <NoticesWindow bell={bell} open={open} onOpen={setOpen} /> : null}
    </div>
  )
}

const WORD = ' '

/** Today's date, across from the bell (D-522): it keeps its place, and stands on glass once the page passes under it. */
function DateCapsule({ quiet }: { readonly quiet: boolean }) {
  const today = useToday()
  const renewed = useFeature(FEATURE_IDS.phoneBoard)
  if (!renewed || today === null) return null
  return (
    <p className={`pointer-events-none absolute start-sm top-sm flex h-tab items-center rounded-full px-md text-body font-semibold tabular-nums ${quiet ? 'border border-transparent' : 'glass-clear'}`}>
      {[formatDate(today, 'weekdayLong'), formatDate(today, 'dayMonthDigits')].join(WORD)}
    </p>
  )
}

export interface PageFrameProps {
  /** The bell, on "היום" alone. */
  readonly updates?: boolean
  /** What stands in the tab bar's place while something is selected. */
  readonly tray?: ReactNode
  /** A page that holds a table on a wide screen takes the width it needs, not the feed's column (D-460). */
  readonly wide?: boolean
  /** Its first line stands where the head of the calendar does (D-536), so nothing jumps between the two. */
  readonly high?: boolean
  readonly children: ReactNode
}

const MOTIONS = { in: 'page-in', back: 'page-back' } as const

export function PageFrame({ updates = false, tray = null, wide = false, high = false, children }: PageFrameProps) {
  const chrome = useShellChrome()
  // As it came into sight: a page that stays never moves again.
  const [motion] = useState(useContext(PageMotionContext))
  const [scrolled, setScrolled] = useState(false)
  const [scroller, setScroller] = useState<HTMLElement | null>(null)
  const { cover, bindScroller, onScroll } = chrome
  const bind = useCallback(
    (element: HTMLElement | null) => {
      setScroller(element)
      bindScroller(element)
    },
    [bindScroller],
  )
  const hasTray = tray !== null
  useEffect(() => {
    cover(hasTray)
    return () => {
      cover(false)
    }
  }, [cover, hasTray])
  return (
    <main className="absolute inset-safe isolate">
      <div
        ref={bind}
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop
          setScrolled(top > SHELL.bandFromPx)
          onScroll(top)
        }}
        // The scroller holds what is placed in it, a reader's hidden text too, so nothing hangs below the screen (D-497).
        className="relative h-full overflow-x-hidden overflow-y-auto"
      >
        <div className={`mx-auto flex w-full flex-col gap-lg px-lg ${high ? 'pt-snug' : 'pt-xl'} pb-page-end ${wide ? 'md:max-w-wide-page' : 'max-w-drawer'} ${motion === null ? '' : MOTIONS[motion]}`}>
          <PageScrollContext value={scroller}>{children}</PageScrollContext>
        </div>
      </div>
      <div
        aria-hidden
        className={`blur-band pointer-events-none absolute inset-x-none top-none h-band transition-opacity duration-ui ease-standard motion-reduce:transition-none ${scrolled ? 'opacity-100' : 'opacity-0'}`}
      />
      {updates ? <DateCapsule quiet={!scrolled} /> : null}
      {updates ? <UpdatesCircle quiet={!scrolled} /> : null}
      {hasTray ? <div className="pointer-events-none absolute inset-x-lg bottom-lg flex justify-center">{tray}</div> : null}
    </main>
  )
}

/**
 * A page's one heading. It can take the keyboard: a page that opens over a destination starts on it (`opens`), and
 * the keyboard lands on it when the control that held it is gone.
 */
export function PageHeading({ opens = false, className, children }: { readonly opens?: boolean; readonly className: string; readonly children: ReactNode }) {
  const { bindHeading } = useShellChrome()
  const bind = useCallback(
    (element: HTMLHeadingElement | null) => {
      bindHeading(element)
      if (opens) element?.focus()
    },
    [bindHeading, opens],
  )
  return (
    <h1 ref={bind} tabIndex={-1} className={`${className} outline-none`}>
      {children}
    </h1>
  )
}

/** The first line of a page: it keeps clear of the corner circle. */
export function PageHead({ children }: { readonly children: ReactNode }) {
  return <header className="flex min-h-touch flex-col justify-center gap-2xs pe-action">{children}</header>
}
