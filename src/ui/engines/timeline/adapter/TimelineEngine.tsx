import { BOARD, FEATURE_IDS } from '@config'
import { useDateWindow, useFeature, useToday, type DateWindow } from '@logic'
import { useMemo } from 'react'
import { BoardEngine, type BoardFrame } from '../../../board/BoardEngine'
import { BoardScreen } from '../../../board/BoardScreen'
import { useRangeHead } from '../../../board/rangeHead'
import { useIsDesktop } from '../../../patterns/media'
import { useBoardDrag } from './boardDrag'
import { DragOverlay } from './DragOverlay'
import { PhoneTimelineEngine } from './phone/PhoneTimelineEngine'
import { PersonTimeline } from './PersonTimeline'
import type { PinchDirection } from './pinchZoom'

// The timeline as the viewport shows it (D-480, D-491): the person bars on every width. The adapter is the only part
// that meets the domain; the frame around it, the window, the filter and the empty states, is every engine's (D-174).
// A wide screen drags its bars (D-143) and says what a drag would do in the drag's card; a phone pinches its range.

/** A wide screen's timeline: the person bars, dragged. */
function WideTimeline({ frame }: { readonly frame: BoardFrame }) {
  const soldiers = useMemo(() => frame.model.items.flatMap((item) => (item.kind === 'soldier' ? [item.soldier] : [])), [frame.model.items])
  const drag = useBoardDrag(frame.window, soldiers)
  return (
    <>
      <PersonTimeline frame={frame} onStep={NO_STEP} pinch={null} drag={drag} nameColumnPx={BOARD.timeline.wideNameColumnPx} />
      <DragOverlay drag={drag} />
    </>
  )
}

const NO_STEP = () => undefined
const PINCH_RANGES = BOARD.timeline.pinchRanges

type PinchKind = (typeof PINCH_RANGES)[number]

/**
 * A pinch steps the range (OI-399, D-501): fingers apart show fewer days (a rotation, a month, a week), together more. A
 * range the steps do not hold (another range) starts from a month. The rotation is the one the window is on, or the one
 * that holds its first day, or the latest. `next` names where a pinch would land, so the days settle on its width
 * before the range changes.
 */
function usePinchRange(window: DateWindow | null): { readonly next: (direction: PinchDirection) => PinchKind | null; readonly step: (direction: PinchDirection) => void } {
  const { rotations, setRange, showRotation } = useDateWindow()
  return useMemo(() => {
    const next = (direction: PinchDirection): PinchKind | null => {
      if (window === null) return null
      const at = PINCH_RANGES.indexOf(window.kind === 'rotation' || window.kind === 'week' || window.kind === 'month' ? window.kind : 'month')
      const kind = PINCH_RANGES[direction === 'spread' ? at - 1 : at + 1]
      if (kind === undefined) return null
      if (kind === 'rotation' && rotations.length === 0) return null
      return kind
    }
    const step = (direction: PinchDirection) => {
      if (window === null) return
      const kind = next(direction)
      if (kind === null) return
      if (kind !== 'rotation') {
        setRange(kind)
        return
      }
      const rotation =
        rotations.find((candidate) => candidate.start_date <= window.from && (candidate.end_date === null || candidate.end_date >= window.from)) ??
        rotations.at(-1)
      if (rotation !== undefined) showRotation(rotation.id)
    }
    return { next, step }
  }, [window, rotations, setRange, showRotation])
}

/** The timeline engine: on a phone the new board's (D-511), once this deploy shows it; the one of before otherwise. */
export function TimelineEngine() {
  const desktop = useIsDesktop()
  const today = useToday()
  const renewed = useFeature(FEATURE_IDS.phoneBoard)
  return !desktop && renewed && today !== null ? <PhoneTimelineEngine today={today} /> : <RangeTimelineEngine desktop={desktop} />
}

function RangeTimelineEngine({ desktop }: { readonly desktop: boolean }) {
  const { head, board } = useRangeHead('timeline', !desktop)
  const today = useToday()
  const pinch = usePinchRange(board.window)
  // A phone's list that starts at the top: its title gives way to the centered capsule once it is scrolled (§1.5,
  // OI-399). A wide screen keeps its head: its arrows and "היום" are the mouse's only way to step the range (D-496).
  const listHead = useMemo(() => ({ ...head, collapses: !desktop }), [head, desktop])
  return (
    <BoardScreen head={listHead}>
      {/* A range a pinch or a step changes keeps the last board in sight while the next one is read (D-501). */}
      <BoardEngine window={board.window} today={today} keepLast>
        {(frame) =>
          desktop ? (
            <WideTimeline frame={frame} />
          ) : (
            <PersonTimeline frame={frame} onStep={board.step} pinch={pinch} drag={null} nameColumnPx={BOARD.timeline.nameColumnPx} />
          )
        }
      </BoardEngine>
    </BoardScreen>
  )
}
