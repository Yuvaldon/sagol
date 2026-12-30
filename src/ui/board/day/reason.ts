import type { DayEvent } from '@logic'
import type { LucideIcon } from 'lucide-react'
import { iconOf } from '../../theme/icons'
import { typeName } from '../labels'

/** Why someone is away, as every row says it: the type's icon and name. */
export interface RowReason {
  readonly Icon: LucideIcon | null
  readonly text: string
}

/** A leave says why it is; an ordinary one of the round says nothing. */
export function reasonOf(event: DayEvent): RowReason | null {
  const { leave } = event.entry
  return leave.layer === 'round' ? null : { Icon: iconOf(leave.type?.icon_key ?? null), text: typeName(leave) }
}
