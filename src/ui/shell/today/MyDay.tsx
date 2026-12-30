import { t } from '@i18n'
import { fullName, useMyLeaves, useMyLeavesAccess, usePresentWithMe, useRotationScope } from '@logic'
import { ClipboardList, Users } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { LeaveRows } from '../../board/day/LeaveRows'
import { SectionTitle, type SectionTitleProps } from '../../kit/SectionTitle'

// "היום" of a soldier (D-532): under the greeting, every request of theirs with where it stands, and who is on base with
// them. Nothing is folded and nothing has to be looked for. A part with nothing in it is absent.

function Part({ Icon, title, children }: { readonly Icon: SectionTitleProps['Icon']; readonly title: string; readonly children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-md">
      <h2 id={id} className="flex min-h-touch items-center gap-cozy">
        <SectionTitle Icon={Icon}>{title}</SectionTitle>
      </h2>
      {children}
    </section>
  )
}

/** "הבקשות שלי": every request until its last day passes, whatever the answer. */
export function MyRequests() {
  const mine = useMyLeavesAccess()
  const { requests } = useRotationScope()
  const leaves = useMyLeaves()
  if (!requests || mine?.view !== true || leaves.status !== 'ready' || leaves.value.current.length === 0) return null
  return (
    <Part Icon={ClipboardList} title={t('today.myRequests')}>
      <LeaveRows leaves={leaves.value.current} own />
    </Part>
  )
}

/** "איתך היום" (D-478, D-479): who of the reader's own unit is on base today, by name only. The server answers the names. */
export function WithMe() {
  const present = usePresentWithMe()
  if (present.status !== 'ready' || present.value === null || present.value.length === 0) return null
  return (
    <Part Icon={Users} title={t('today.withMe')}>
      <ul className="flex flex-col gap-cozy">
        {present.value.map((soldier) => (
          <li key={soldier.id} className="text-body">
            {fullName(soldier)}
          </li>
        ))}
      </ul>
    </Part>
  )
}
