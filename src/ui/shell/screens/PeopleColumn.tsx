import { SHELL } from '@config'
import { t } from '@i18n'
import { Inbox, Users } from 'lucide-react'
import type { CSSProperties } from 'react'

// A sketch, for pictures only: the two lists over a held people tab, as the views are over the board's.

const ICON = 22
const ROWS = [
  { Icon: Users, labelKey: 'screens.people' },
  { Icon: Inbox, labelKey: 'screens.requests' },
] as const

type Place = CSSProperties & Record<'--up', string>

export function PeopleColumn() {
  const { firstPx, stepPx } = SHELL.views
  return (
    <div className="view-column people-column pointer-events-auto">
      <span aria-hidden className="view-veil" style={{ height: firstPx + ROWS.length * stepPx }} />
      {ROWS.map(({ Icon, labelKey }, index) => {
        const place: Place = { '--up': `${String(firstPx + index * stepPx)}px` }
        return (
          <span key={labelKey} style={place} className="view-row whitespace-nowrap text-heading font-medium text-text">
            <Icon aria-hidden size={ICON} strokeWidth={1.9} className="relative shrink-0" />
            <span className="relative">{t(labelKey)}</span>
          </span>
        )
      })}
    </div>
  )
}
