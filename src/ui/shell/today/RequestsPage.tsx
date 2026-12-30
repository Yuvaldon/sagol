import { FEATURE_IDS, PANEL_IDS } from '@config'
import { t } from '@i18n'
import { useFeature, usePanel, usePendingRequests } from '@logic'
import { LeaveRows } from '../../board/day/LeaveRows'
import { CardDoor } from '../../kit/Card'
import { EmptyNotice, FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { ApproveNowSwitch } from '../ApproveNowSwitch'
import { PageTop } from '../manage/PageTop'
import { PageFrame } from '../PageFrame'
import { RequestRows } from './Requests'

// Every request that waits for the actor (D-459): the page behind the title of "בקשות לאישור". It replaces "awaiting
// me" of D-255. The requests that closed, which the board does not draw, are a door away.

export function RequestsPage() {
  const panel = usePanel()
  const pending = usePendingRequests()
  const rows = useFeature(FEATURE_IDS.phoneBoard)
  return (
    <PageFrame>
      <PageTop titleKey="today.approvals" />
      <ApproveNowSwitch />
      <section aria-label={t('inbox.pendingLabel')} className={`flex flex-col ${rows ? '' : 'rounded-card bg-surface p-lg'}`}>
        {pending.status === 'failed' ? (
          <FailureNotice error={pending.error} />
        ) : pending.status === 'loading' ? (
          <LoadingNotice />
        ) : pending.value.length === 0 ? (
          <EmptyNotice titleKey="inbox.emptyPendingTitle" bodyKey="inbox.emptyPendingBody" headingLevel={2} />
        ) : rows ? (
          <LeaveRows leaves={pending.value} />
        ) : (
          <RequestRows leaves={pending.value} />
        )}
      </section>
      <CardDoor
        labelKey="today.closedDoor"
        onPress={() => {
          panel.open(PANEL_IDS.leaveClosed)
        }}
      />
    </PageFrame>
  )
}
