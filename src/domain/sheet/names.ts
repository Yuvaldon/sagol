import type { Soldier, SoldierId } from '@contracts'
import { normalizeName } from '../accounts'

// Whom a soldier is in the sheet (D-600). The sheet knows people by their names alone, so a name is matched only where
// nobody could be mistaken for another; everyone else waits for a person.

export type NamedSoldier = Pick<Soldier, 'id' | 'first_name' | 'last_name'>

/** What a list adds to a name in brackets, such as how the person is called. */
const IN_BRACKETS = /\([^)]*\)/gu

const keyOf = (name: string): string => normalizeName(name.replace(IN_BRACKETS, ' '))

/** The items whose key is theirs alone. */
function unique<T>(items: readonly T[], key: (item: T) => string): Map<string, T> {
  const byKey = new Map<string, T | null>()
  for (const item of items) byKey.set(key(item), byKey.has(key(item)) ? null : item)
  return new Map([...byKey].flatMap(([name, item]) => (item === null || name === '' ? [] : [[name, item]])))
}

/**
 * The soldiers whose full name is one free name of the sheet and nobody else's: quotes, hyphens, final letters and what stands in
 * brackets aside. A name that two soldiers share, or that stands twice in the sheet, matches nobody.
 */
export function matchNames(soldiers: readonly NamedSoldier[], names: readonly string[], taken: Iterable<string>): Map<SoldierId, string> {
  const used = new Set(taken)
  const there = unique(names, keyOf)
  const ours = unique(soldiers, (soldier) => keyOf([soldier.first_name, soldier.last_name].join(' ')))
  const matches = new Map<SoldierId, string>()
  for (const [key, soldier] of ours) {
    const name = there.get(key)
    if (name !== undefined && !used.has(name)) matches.set(soldier.id, name)
  }
  return matches
}
