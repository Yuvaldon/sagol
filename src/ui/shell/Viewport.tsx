import { useSession, useToday } from '@logic'
import { useState } from 'react'
import { EmptyNotice, LoadingNotice } from '../patterns/Notices'
import { useBoardView } from '../board/views'
import { EventCalendar } from '../engines/calendar/adapter/phone/EventCalendar'
import { OwnTurn, OwnTurnContext } from '../engines/calendar/adapter/phone/ownShown'
import { engineOf } from '../engines/registry'
import { useNoBoard } from './boardShown'
import { useScreens } from './screens/screens'

// The central viewport (D-023): it shows the active engine from the registry, each in the board's frame (D-480). Every
// engine needs today. A soldier who may not view the organization and reads no soldier at all sees a notice (D-151,
// D-160). In routine (שגרה), with no rotation in scope, the board still shows, under a band that says so (D-257, D-296).

const CENTERED = 'flex h-full items-center justify-center px-lg'

/** The reader's own calendar (D-536): one screen at every width, and nothing of a board in it. */
function OwnCalendar() {
  const session = useSession()
  const today = useToday()
  if (session.status !== 'ready' || today === null) {
    return (
      <div className={CENTERED}>
        <LoadingNotice />
      </div>
    )
  }
  const soldierId = session.value.status === 'linked' ? session.value.soldier_id : null
  return (
    <div className="mx-auto h-full w-full max-w-wide-page">
      <EventCalendar today={today} soldierId={soldierId} plain />
    </div>
  )
}

export function Viewport() {
  const screens = useScreens()
  // Both calendars are drawn here, so one's own days open from the one into the other (D-592).
  const [turn] = useState(() => new OwnTurn())
  return <OwnTurnContext value={turn}>{screens?.whose.who === 'me' ? <OwnCalendar /> : <BoardViewport />}</OwnTurnContext>
}

function BoardViewport() {
  const { view } = useBoardView()
  const today = useToday()
  const noBoard = useNoBoard()
  if (noBoard) {
    return (
      <div className={CENTERED}>
        <EmptyNotice titleKey="timeline.noDayTitle" bodyKey="timeline.noDayBody" headingLevel={2} />
      </div>
    )
  }
  if (today === null) {
    return (
      <div className={CENTERED}>
        <LoadingNotice />
      </div>
    )
  }
  const { Engine } = engineOf(view)
  return <Engine />
}
