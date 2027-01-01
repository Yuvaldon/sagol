import type { Unit, UnitId } from '@contracts'

type NamedUnit = Pick<Unit, 'id' | 'name' | 'parent_id'>

const KEY = '\n'

/**
 * What each unit of a list is called (D-540): its own name, and the names above it, the nearest first, only as far as it
 * takes to tell it from another unit of the list that goes by the same.
 */
export function unitNamesOf(unitIds: Iterable<UnitId>, unitById: ReadonlyMap<UnitId, NamedUnit>): ReadonlyMap<UnitId, readonly string[]> {
  const chains = new Map([...new Set(unitIds)].map((unitId) => [unitId, chainOf(unitId, unitById)]))
  const shown = new Map([...chains.keys()].map((unitId) => [unitId, 1]))
  for (;;) {
    const alike = new Map<string, UnitId[]>()
    for (const [unitId, chain] of chains) {
      const key = chain.slice(0, shown.get(unitId)).join(KEY)
      alike.set(key, [...(alike.get(key) ?? []), unitId])
    }
    const longer = [...alike.values()].filter((units) => units.length > 1).flat().filter((unitId) => (shown.get(unitId) ?? 0) < (chains.get(unitId)?.length ?? 0))
    if (longer.length === 0) break
    for (const unitId of longer) shown.set(unitId, (shown.get(unitId) ?? 0) + 1)
  }
  return new Map([...chains].map(([unitId, chain]) => [unitId, chain.slice(0, shown.get(unitId))]))
}

/** The unit's name, then each one above it. */
function chainOf(unitId: UnitId, unitById: ReadonlyMap<UnitId, NamedUnit>): readonly string[] {
  const seen = new Set<UnitId>()
  const names: string[] = []
  for (let current = unitById.get(unitId); current !== undefined && !seen.has(current.id); current = current.parent_id === null ? undefined : unitById.get(current.parent_id)) {
    seen.add(current.id)
    names.push(current.name)
  }
  return names
}
