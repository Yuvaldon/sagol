import type { SoldierId } from '@contracts'
import { t } from '@i18n'
import { NO_GROUPING, fullName, usePeopleList, type PeopleView } from '@logic'
import { useState } from 'react'
import { groupLabel } from '../../board/labels'
import { PersonRow } from '../../kit/PersonRow'
import { StopDrawer } from '../../kit/StopDrawer'
import { EmptyNotice, FailureNotice, LoadingNotice } from '../../patterns/Notices'
import { TextField } from '../../primitives/fields'

// Whom to look at the app as (D-507): every active soldier with their rank and unit, the senior first, so a commander and
// a soldier are both at hand.

const SEPARATOR = ' · '
const VIEW: PeopleView = { sort: 'rank', group: NO_GROUPING, inactive: false, days: false }

export interface ViewAsDrawerProps {
  /** The administrator, who is not someone else to look as. */
  readonly self: SoldierId
  readonly onChoose: (soldierId: SoldierId) => void
  readonly onClose: () => void
}

export function ViewAsDrawer({ self, onChoose, onClose }: ViewAsDrawerProps) {
  const [query, setQuery] = useState('')
  const list = usePeopleList(VIEW, query)
  const rows = list.status === 'ready' ? list.value.items.filter((item) => item.kind === 'soldier').filter((row) => row.soldier.id !== self) : []
  return (
    <StopDrawer opensAt="full" title={t('testingTools.viewAs')} detail={t('testingTools.viewAsDetail')} onClose={onClose}>
      <div className="flex flex-col gap-md">
        <TextField labelKey="testingTools.search" name="view_as" value={query} onChange={setQuery} error={null} />
        {list.status === 'failed' ? (
          <FailureNotice error={list.error} />
        ) : list.status === 'loading' ? (
          <LoadingNotice />
        ) : rows.length === 0 ? (
          <EmptyNotice titleKey="testingTools.nobody" />
        ) : (
          <ul aria-label={t('testingTools.viewAs')} className="flex flex-col rounded-card bg-surface px-lg">
            {rows.map((row) => (
              <li key={row.key} className="border-b border-divider-strong last:border-b-0 *:border-b-0">
                <PersonRow
                  name={fullName(row.soldier)}
                  detail={[...(row.rank === null ? [] : [row.rank.title]), groupLabel(row.unit)].join(SEPARATOR)}
                  onPress={() => {
                    onChoose(row.soldier.id)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </StopDrawer>
  )
}
