import { GESTURE, HOVER_MEDIA_QUERY, SWIPE_ROW } from '@config'
import { Check, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { createVelocityTracker } from './gesture'
import { swallowNextClick } from './pointer'
import { atScreenEdge, axisOf, createOpenRowStore, offsetOf, settle, travelOf, type Axis } from './swipeRow'

// The one quick answer on a request row (D-498, D-516): the movements, the board's day, "בקשות לאישור" of "היום" and its
// page, and the join requests. A finger pushes the row's end inward, to the right on a right-to-left screen, and the row
// gets shorter by as much, its name in its place; at the end it leaves stand two circles, ✓ nearer the row and ✕ at the
// edge. The swipe only uncovers them, however far or fast it goes: an answer is always a press. Let go past half of
// their room, or in a flick, the row stays open; otherwise it springs back. One row of the app is open at a time; a tap on
// it, on another row or anywhere else closes it, and so does a scroll the person makes.
// Swipe is never the only way (D-458): the circles are buttons, after the row in the document and the keyboard's order,
// and reaching one opens the row; Escape closes it. A pointer that hovers opens the row under it, as Gmail's rows do on a
// desktop. The row's own press opens the full request, where every answer is.
// A finger moves the row's end one to one (D-500): written straight to the row on each move, with no render in between.
// A long press neither selects the row's text nor opens the phone's callout. A tap elsewhere closes a row a finger opened
// and does only that, as a phone's own lists do.

/** One of the circles: what it says to a reader, and the answer it gives. */
export interface SwipeAnswer {
  readonly label: string
  readonly onAnswer: () => void
}

export interface SwipeRowProps {
  /** ✓: absent where the actor may not approve, or where the request offers no quick approval. */
  readonly approve: SwipeAnswer | null
  /** ✕: absent where the actor may not reject, or where the request offers no quick rejection. */
  readonly reject: SwipeAnswer | null
  /** The row's own press: the full request. */
  readonly onOpen: () => void
  /** The row's content, told whether the row is open: a marker that the circles replace hides while it is. */
  readonly children: (open: boolean) => ReactNode
  /** What stands at the row's end beside its button, such as a chip with its own menu; hidden while the row is open. */
  readonly trailing?: ReactNode
  /** A line the row grows by while it is open (the impact line, §1.9). Mounted only then. */
  readonly whenOpen?: () => ReactNode
  /** The row's button: its layout, and a fill other than the surface's. */
  readonly className: string
  /** Attributes of the row's button, such as the request it stands for. */
  readonly buttonProps?: Readonly<Record<string, string>>
  /** What the row lies on: the page itself, or a card, whose color the circles then set themselves off from. */
  readonly on?: 'page' | 'card'
  /** The row's layer: its fill and its shape. */
  readonly layerClassName?: string
  /** The row as a whole: where it sits in its list. */
  readonly rowClassName?: string
}

const openRows = createOpenRowStore()

const CIRCLE =
  'flex size-touch shrink-0 cursor-pointer items-center justify-center rounded-full outline-focus -outline-offset-2 data-pressed:bg-board-touch data-focus-visible:outline-2'
const GROUNDS = { page: 'bg-surface', card: 'bg-inner' } as const
const APPROVE_ICON = 20
const REJECT_ICON = 20
/** How far what stands at the row's end has given way, 0 to 1 (`swipe-end`). */
const SWIPED = '--swiped'
const OPENED: CSSProperties & Record<typeof SWIPED, number> = { [SWIPED]: 1 }
const STROKE = 2.4

interface Press {
  readonly pointerId: number
  readonly x: number
  readonly y: number
  /** How much of the circles the row uncovered when the finger went down. */
  readonly base: number
  readonly width: number
  readonly direction: 'rtl' | 'ltr'
  axis: Axis
  /** Where the row's edge stands now, in px of the circles uncovered. */
  offset: number
}


function hovers(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(HOVER_MEDIA_QUERY).matches
}

export function SwipeRow({ approve, reject, onOpen, children, trailing = null, whenOpen, className, buttonProps, on = 'card', layerClassName = 'bg-surface', rowClassName = '' }: SwipeRowProps) {
  const id = useId()
  const row = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const circles = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const press = useRef<Press | null>(null)
  /** The press that just ended dragged the row: it is not also a tap. */
  const dragged = useRef(false)
  /** A finger drags the row's edge: the layer's margin is then written by the gesture, not by a render. */
  const [dragging, setDragging] = useState(false)
  const tracker = useRef(createVelocityTracker(GESTURE.velocityWindowMs))
  const openedBy = useSyncExternalStore(
    openRows.subscribe,
    () => openRows.openedBy(id),
    () => null,
  )
  const answers = [approve, reject].filter((answer) => answer !== null).length
  const open = openedBy !== null
  const shown = open || dragging

  // While open, a press anywhere else closes it, and so does a scroll the person makes: a finger's starts with a press
  // (on the row itself it is a vertical drag, below), a wheel's is the wheel. A list that moves its own scroll, to keep
  // its place or reach a day, closes nothing. The keyboard's open row stays while the keyboard is in it.
  useEffect(() => {
    if (openedBy === null) return
    const outside = (event: globalThis.PointerEvent) => {
      if (event.target instanceof Node && row.current?.contains(event.target) === true) return
      openRows.close(id)
      // A tap that closes a row a finger opened does nothing else; a press that goes on to scroll or swipe still does.
      if (openedBy !== 'swipe') return
      const from = { x: event.clientX, y: event.clientY }
      const up = (lifted: globalThis.PointerEvent) => {
        document.removeEventListener('pointerup', up, true)
        if (lifted.pointerId !== event.pointerId) return
        if (Math.hypot(lifted.clientX - from.x, lifted.clientY - from.y) <= GESTURE.slopPx) swallowNextClick({ x: lifted.clientX, y: lifted.clientY })
      }
      document.addEventListener('pointerup', up, true)
    }
    const wheel = () => {
      if (openedBy === 'focus' && row.current?.contains(document.activeElement) === true) return
      openRows.close(id)
    }
    document.addEventListener('pointerdown', outside, true)
    document.addEventListener('wheel', wheel, { capture: true, passive: true })
    return () => {
      document.removeEventListener('pointerdown', outside, true)
      document.removeEventListener('wheel', wheel, { capture: true })
    }
  }, [openedBy, id])

  // A row that leaves (its request answered) is no longer the open one.
  useEffect(
    () => () => {
      openRows.close(id)
    },
    [id],
  )

  const moveTo = (offset: number) => {
    if (layer.current === null) return
    layer.current.style.marginInlineEnd = `${offset}px`
    layer.current.style.setProperty(SWIPED, String(Math.min(1, offset / SWIPE_ROW.endPx)))
  }

  const finish = () => {
    const current = press.current
    press.current = null
    if (current?.axis !== 'sideways') return
    dragged.current = true
    // Toward open is the way the row's end is pushed: right on a right-to-left screen.
    const speed = tracker.current.velocity() * (current.direction === 'rtl' ? 1 : -1)
    const release = { velocity: speed, flingPxPerMs: SWIPE_ROW.flickPxPerMs, projectionMs: 0 }
    const settled = settle(current.base, Math.min(current.offset, current.width), current.width, current.width * SWIPE_ROW.openShare, release)
    if (settled === 'open') openRows.open(id, 'swipe')
    else openRows.close(id)
    if (layer.current !== null) {
      layer.current.style.marginInlineEnd = ''
      layer.current.style.removeProperty(SWIPED)
      layer.current.style.willChange = ''
    }
    setDragging(false)
  }

  const gestures =
    answers === 0
      ? {}
      : {
          onPointerDownCapture: (event: PointerEvent) => {
            dragged.current = false
            // A second finger makes a pinch, never a swipe; a mouse drags with its main button only.
            if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
            if (event.target instanceof Node && circles.current?.contains(event.target) === true) return
            if (event.pointerType === 'touch' && atScreenEdge(event.clientX, window.innerWidth, SWIPE_ROW.edgePx)) return
            const width = circles.current?.offsetWidth ?? 0
            const direction = row.current !== null && getComputedStyle(row.current).direction === 'ltr' ? 'ltr' : 'rtl'
            const base = open ? width : 0
            press.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, base, width, direction, axis: 'undecided', offset: base }
            tracker.current.reset()
            tracker.current.add(event.timeStamp, event.clientX)
          },
          onPointerMoveCapture: (event: PointerEvent) => {
            const current = press.current
            if (current?.pointerId !== event.pointerId) return
            tracker.current.add(event.timeStamp, event.clientX)
            if (current.axis === 'undecided') {
              current.axis = axisOf(event.clientX - current.x, event.clientY - current.y, SWIPE_ROW.slopPx)
              if (current.axis === 'vertical') {
                press.current = null
                if (openedBy === 'swipe') openRows.close(id)
                return
              }
              if (current.axis !== 'sideways') return
              // The row keeps the finger while it drags, wherever the finger goes.
              try {
                row.current?.setPointerCapture(event.pointerId)
              } catch {
                // A pointer that is already gone has nothing to keep.
              }
              if (layer.current !== null) layer.current.style.willChange = 'margin-inline-end'
              setDragging(true)
            }
            current.offset = offsetOf(current.base, travelOf(current.x, event.clientX, current.direction), current.width, SWIPE_ROW.give)
            moveTo(current.offset)
          },
          onPointerUpCapture: (event: PointerEvent) => {
            if (press.current?.pointerId === event.pointerId) finish()
          },
          onPointerCancel: () => {
            const current = press.current
            finish()
            // A press the browser cancelled was a scroll starting on the row.
            if (current?.axis === 'undecided' && openedBy === 'swipe') openRows.close(id)
          },
          // A long press on a row that swipes is not a press for the phone's menu.
          onContextMenu: (event: { readonly preventDefault: () => void }) => {
            if (press.current !== null) event.preventDefault()
          },
          onPointerEnter: (event: PointerEvent) => {
            if (event.pointerType === 'mouse' && openedBy === null && hovers()) openRows.open(id, 'hover')
          },
          onPointerLeave: (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || openedBy !== 'hover') return
            if (row.current?.contains(document.activeElement) === true) return
            openRows.close(id)
          },
          onFocus: (event: { readonly target: EventTarget }) => {
            if (openedBy !== null) return
            if (event.target instanceof Node && circles.current?.contains(event.target) === true) openRows.open(id, 'focus')
          },
          onBlur: (event: { readonly relatedTarget: EventTarget | null }) => {
            if (openedBy !== 'focus') return
            if (event.relatedTarget instanceof Node && row.current?.contains(event.relatedTarget) === true) return
            openRows.close(id)
          },
          onKeyDown: (event: KeyboardEvent) => {
            if (event.key !== 'Escape' || openedBy === null) return
            // Escape is the row's while it is open: a drawer around it stays (D-496).
            event.preventDefault()
            event.stopPropagation()
            openRows.close(id)
            button.current?.focus()
          },
        }

  const answer = (chosen: SwipeAnswer) => {
    openRows.close(id)
    chosen.onAnswer()
  }

  const edge = open ? (answers === 2 ? 'me-swipe-open' : 'me-swipe-one') : 'me-none'
  return (
    <div ref={row} {...gestures} className={`relative isolate ${answers === 0 ? '' : 'no-callout touch-pan-y'} ${rowClassName}`}>
      <div
        ref={layer}
        className={`relative z-10 flex items-center ${layerClassName} ${edge} ${dragging ? '' : 'swipe-motion'}`}
        // Only the open state is a render's to say: a finger writes its own.
        {...(open && !dragging ? { style: OPENED } : {})}
      >
        <AriaButton
          ref={button}
          {...buttonProps}
          onPress={() => {
            if (dragged.current) {
              dragged.current = false
              return
            }
            // A row a finger opened closes at a tap; one a pointer or the keyboard opened still opens its request.
            if (openedBy === 'swipe') {
              openRows.close(id)
              return
            }
            onOpen()
          }}
          className={className}
        >
          {children(shown)}
          {open && whenOpen !== undefined ? whenOpen() : null}
        </AriaButton>
        {shown ? null : trailing}
      </div>
      {answers === 0 ? null : (
        // Unseen while the row covers them, so nothing of them shows at its edge.
        <div ref={circles} className={`absolute inset-y-none end-none flex items-center gap-snug ps-sm ${shown ? '' : 'opacity-0'}`}>
          {approve === null ? null : (
            <AriaButton
              aria-label={approve.label}
              onPress={() => {
                answer(approve)
              }}
              className={`${CIRCLE} ${GROUNDS[on]} text-status-ok-text`}
            >
              <Check aria-hidden size={APPROVE_ICON} strokeWidth={STROKE} />
            </AriaButton>
          )}
          {reject === null ? null : (
            <AriaButton
              aria-label={reject.label}
              onPress={() => {
                answer(reject)
              }}
              className={`${CIRCLE} ${GROUNDS[on]} text-status-rejected-text`}
            >
              <X aria-hidden size={REJECT_ICON} strokeWidth={STROKE} />
            </AriaButton>
          )}
        </div>
      )}
    </div>
  )
}
