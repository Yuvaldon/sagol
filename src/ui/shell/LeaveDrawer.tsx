import { FEATURE_IDS, NEW_ENTITY, PANEL_IDS, ROUND_ENTITY } from '@config'
import { t } from '@i18n'
import { useFeature, useLeave, useLeaveTypes, usePanel, useRequestForm } from '@logic'
import { Suspense } from 'react'
import { StopDrawer } from '../kit/StopDrawer'
import { typeNameOf } from '../modules/leaves/leaveText'
import { NewRequest } from '../modules/leaves/request/NewRequest'
import { deferred } from '../patterns/deferred'
import { useFloats } from '../patterns/floats'
import { LoadingNotice } from '../patterns/Notices'
import { useNotices } from './notices'
import { RequestsScope } from './today/RequestsScope'

// The `leaves` panel in the drawer of the new interface (D-454): "יציאה חדשה", and the leave card, which the drawer
// names by the leave's type. Both live in the URL, as every module panel does (D-092).

const ActCard = deferred(() => import('../modules/leaves/LeaveCard').then((module) => module.LeaveCard))
const LeavesModule = deferred(() => import('../modules/leaves/LeavesModule').then((module) => module.LeavesModule))

function Body() {
  return (
    <Suspense fallback={<LoadingNotice />}>
      <LeavesModule />
    </Suspense>
  )
}

/** A new request of the pilot's two screens: the form opens small, on the days and the people it was asked for (D-544). */
function NewRequestPanel({ onClose }: { readonly onClose: () => void }) {
  const panel = usePanel()
  const form = useRequestForm()
  const notices = useNotices()
  if (form === null) return null
  return (
    <NewRequest
      key={JSON.stringify(panel.draft)}
      form={form}
      draft={panel.draft}
      onClose={onClose}
      onSent={() => {
        notices.say(t('request.sent'))
        onClose()
      }}
    />
  )
}

/** The leave card: it opens at half height, with what the leave is and what can be done with it, and grows for its history. */
function LeaveCard({ id, onClose }: { readonly id: string; readonly onClose: () => void }) {
  const leave = useLeave(id)
  const types = useLeaveTypes()
  const type = leave.status === 'ready' && types.status === 'ready' ? (types.value.find((one) => one.id === leave.value.leave_type_id) ?? null) : null
  // Until the leave is read, and for one whose type the actor may not read, the drawer is "כרטיס יציאה".
  const title = leave.status === 'ready' && type !== null ? typeNameOf(type) : t('leaves.cardTitle')
  return (
    <StopDrawer inUrl title={title} onClose={onClose}>
      <Body />
    </StopDrawer>
  )
}

function Panel() {
  const panel = usePanel()
  const floats = useFloats()
  const plans = useFeature(FEATURE_IDS.roundPlanner)
  const small = useFeature(FEATURE_IDS.twoScreens)
  if (panel.panel !== PANEL_IDS.leaves) return null
  if (panel.entity === ROUND_ENTITY) {
    // Without the planner, a turn for several soldiers is entered here in the two screens only: elsewhere the form of a new leave still does it.
    if (!plans && !small) return null
    return (
      <StopDrawer inUrl title={t(plans ? 'manage.round.title' : 'deployments.addTurn')} opensAt="full" onClose={panel.close}>
        <Body />
      </StopDrawer>
    )
  }
  if (small && panel.entity === NEW_ENTITY) return <NewRequestPanel onClose={panel.close} />
  if (floats && panel.entity !== null && panel.entity !== NEW_ENTITY) {
    return (
      <Suspense fallback={null}>
        <ActCard key={panel.entity} id={panel.entity} onClose={panel.close} />
      </Suspense>
    )
  }
  if (panel.entity !== null && panel.entity !== NEW_ENTITY) return <LeaveCard key={panel.entity} id={panel.entity} onClose={panel.close} />
  return (
    <StopDrawer inUrl title={t('leaves.newTitle')} opensAt="full" onClose={panel.close}>
      <Body />
    </StopDrawer>
  )
}

export function LeaveDrawer() {
  const floats = useFloats()
  // The answers of the gantt's card outlive it (D-521): their questions and their toast stand here.
  return floats ? (
    <RequestsScope>
      <Panel />
    </RequestsScope>
  ) : (
    <Panel />
  )
}
