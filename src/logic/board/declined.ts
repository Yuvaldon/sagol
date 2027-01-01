import type { Leave, LeaveId, LeaveType, PropertyDefinition, PropertyDefinitionId, SoldierId } from '@contracts'
import { useMemo } from 'react'
import { useGivenAnswers } from '../leaves/given'
import { useLeavesOfAnyStatus, useLeaveTypes } from '../leaves/hooks'
import { usePropertyDefinitions } from '../properties/hooks'
import type { Loaded } from '../queries/loaded'
import { leaveMatches, type LeaveConditions } from '../view-state/conditions'
import { useAskedOfBoard } from '../view-state/who'
import type { DateWindow } from '../view-state/window'
import { boardLeaves, type BoardLeave } from './leaves'

// The requests that were declined, for a list that still tells of them (D-537). The board itself holds none: a declined
// request changes nothing of who is present. One its soldier took back is not news, and is not here.

export interface Declined {
  readonly of: ReadonlyMap<SoldierId, readonly BoardLeave[]>
  /** As they are stored, for their rows. */
  readonly stored: readonly Leave[]
}

/** `answered`: the leaves whose answer can still be taken back. Until it cannot, each stands where it waited (D-529). */
export function declinedOf(
  leaves: readonly Leave[],
  types: readonly LeaveType[],
  conditions: LeaveConditions,
  definitions: ReadonlyMap<PropertyDefinitionId, PropertyDefinition>,
  answered: (id: LeaveId) => boolean,
): Declined {
  const stored = leaves.filter((leave) => leave.status === 'rejected' && !answered(leave.id) && leaveMatches(conditions, definitions, leave))
  return { of: boardLeaves(stored, types), stored }
}

/** The declined requests of a window that meet the board's own conditions. */
export function useDeclined(window: DateWindow): Loaded<Declined> {
  const leaves = useLeavesOfAnyStatus(window)
  const types = useLeaveTypes()
  const properties = usePropertyDefinitions()
  const given = useGivenAnswers()
  const { leaves: conditions } = useAskedOfBoard().conditions
  return useMemo((): Loaded<Declined> => {
    if (leaves.status !== 'ready') return leaves
    if (types.status !== 'ready') return types
    if (properties.status !== 'ready') return properties
    const definitions = new Map(properties.value.map((definition) => [definition.id, definition]))
    return { status: 'ready', value: declinedOf(leaves.value, types.value, conditions, definitions, (id) => given.has(id)) }
  }, [leaves, types, properties, given, conditions])
}
