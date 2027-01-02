import type { Leave } from '@contracts'
import { t } from '@i18n'
import { useLeave, useLeaveTypeGroups, useLeaveTypes, useSoldiersWithArchived } from '@logic'
import { useState } from 'react'
import { StopDrawer } from '../../kit/StopDrawer'
import { FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { LeaveEditForm } from './LeaveEditForm'
import { personNames } from './leaveText'

const NO_ROWS: readonly never[] = []

/** Changing a leave from a list (D-517): the edit form at once, in its drawer, with nothing to read before it. */
export function LeaveEditDrawer({ leave, onClose }: { readonly leave: Leave; readonly onClose: () => void }) {
  // Opened again on the leave as it is stored, once someone else changed it.
  const [opened, setOpened] = useState(0)
  const stored = useLeave(leave.id)
  const types = useLeaveTypes()
  const groups = useLeaveTypeGroups()
  const soldiers = useSoldiersWithArchived()
  const nameOf = personNames(soldiers.status === 'ready' ? soldiers.value : NO_ROWS)
  return (
    <StopDrawer title={t(leave.batch_id === null ? 'leaves.edit' : 'leaves.requestMove')} detail={soldiers.status === 'ready' ? nameOf(leave.soldier_id) : undefined} opensAt="full" onClose={onClose}>
      {stored.status === 'failed' ? (
        <FailureNotice error={stored.error} />
      ) : stored.status === 'loading' || types.status === 'loading' || groups.status === 'loading' ? (
        <LoadingNotice />
      ) : (
        <LeaveEditForm
          key={opened}
          leave={stored.value}
          types={types.status === 'ready' ? types.value : NO_ROWS}
          groups={groups.status === 'ready' ? groups.value : NO_ROWS}
          closes
          onDone={onClose}
          onReload={() => {
            setOpened(opened + 1)
          }}
        />
      )}
    </StopDrawer>
  )
}
