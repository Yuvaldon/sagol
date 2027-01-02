import { FOCUS_MODE } from '@config'
import { useKeepView, useStartView, useWorkspaceSearch } from '@logic'
import { useEffect, useRef } from 'react'
import { useBoardView } from '../board/views'
import { useBoardShown } from './boardShown'
import type { BuilderTarget } from './builderOpen'
import { useFocusMode } from './focusMode'
import { RuleBuilder } from './RuleBuilder'
import { SavedViewDroppedNotice } from './SavedViewDroppedNotice'
import { useScreens } from './screens/screens'
import { Viewport } from './Viewport'

/**
 * "לוח" (the handoff's board spec; D-455, D-480): the view in sight fills the screen inside the safe area, each in the
 * board's frame (its month title, the view switcher and the options). Focus mode hides the tab bar and the head and
 * leaves a capsule with the month; a phone turned on its side enters it by itself (§2).
 */

/** The page's heading, for readers: the organization (D-175); the board's title is its month. */
function OrganizationName({ name }: { readonly name: string }) {
  return <h1 className="sr-only">{name}</h1>
}

/**
 * The first time the board is opened on an address that names nothing of it, it starts on the soldier's start view,
 * once their preferences are read (D-386). `started` is the workspace's, so a return to the board keeps what was left.
 */
function useStartOnce(started: boolean, onStarted: () => void) {
  const search = useWorkspaceSearch()
  const { settled, open } = useStartView()
  // The pilot opens on the calendar for everyone (D-536).
  const always = useScreens() !== null
  const bare = Object.entries(search).every(([key, value]) => key === 'tab' || value === undefined)
  useEffect(() => {
    if (started || !settled) return
    onStarted()
    if (bare && !always) open()
  }, [started, onStarted, settled, bare, always, open])
}

/**
 * A phone turned on its side enters focus mode (§2), and turning it back brings the bars back (D-512): what the turn hid,
 * the turn returns. Focus mode that was on before the turn stays on. A phone of the pilot's two screens has it from the scope
 * itself (D-595).
 */
function useLandscapeFocus() {
  const { available, on, enter, leave } = useFocusMode()
  const paired = useScreens() !== null
  const turned = useRef(false)
  const focused = useRef(on)
  useEffect(() => {
    focused.current = on
  }, [on])
  useEffect(() => {
    if (!available || paired || typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(FOCUS_MODE.landscape)
    const onChange = () => {
      if (query.matches && !focused.current) {
        turned.current = true
        enter()
      } else if (!query.matches && turned.current) {
        turned.current = false
        leave()
      }
    }
    query.addEventListener('change', onChange)
    return () => {
      query.removeEventListener('change', onChange)
    }
  }, [available, paired, enter, leave])
}

export interface BoardPlaceProps {
  readonly name: string
  /** Whether the board was already opened since the workspace loaded, and the note that it now is. */
  readonly started: boolean
  readonly onStarted: () => void
  readonly building: BuilderTarget | null
  readonly onBuilt: () => void
}

export function BoardPlace({ name, started, onStarted, building, onBuilt }: BoardPlaceProps) {
  const boardShown = useBoardShown()
  useStartOnce(started, onStarted)
  useLandscapeFocus()
  // One's own calendar is no view of the board.
  const whose = useScreens()?.whose
  const { view } = useBoardView()
  useKeepView(whose === undefined || whose.who === 'me' || whose.person !== null ? null : view)
  return (
    <>
      <div className="absolute inset-safe">
        <main className="isolate h-full">
          <OrganizationName name={name} />
          <Viewport />
        </main>
      </div>
      {boardShown ? <SavedViewDroppedNotice /> : null}
      {boardShown && building !== null ? <RuleBuilder target={building} onClose={onBuilt} /> : null}
    </>
  )
}
