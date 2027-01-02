import type { CommandRankId, TagId } from '@contracts'
import { useCallback, useMemo } from 'react'
import type { DayPresence } from '../view-state/boardMark'
import { NO_RULES, useViewFilter, type FilterRule, type ReadRules, type SoldierFilter } from '../view-state/filter'
import { useChangeSearch, useWorkspaceSearch } from '../view-state/search'

// The ready made conditions of a board (D-558): one tag, one rank, and who is present today. Each is chosen from a list and
// written in the address as the builder writes it, so a link, and the builder where it shows, read the same filter.
// Pure first, then the hook.

export interface Chosen {
  readonly tag: TagId | null
  readonly rank: CommandRankId | null
}

type ChoiceRule = Extract<FilterRule, { readonly kind: 'tag' | 'rank' }>

const only = <T>(list: readonly T[]): T | null => (list.length === 1 ? (list[0] ?? null) : null)

/** The choices a filter says; a condition that is more than one choice is none of them. */
export function chosenOf(read: ReadRules): Chosen {
  const rules = read.kind === 'rules' && read.filter.match === 'all' ? read.filter.rules : []
  const tag = only(rules.filter((rule) => rule.kind === 'tag'))
  const rank = only(rules.filter((rule) => rule.kind === 'rank'))
  return {
    tag: tag === null || tag.negate ? null : only(tag.tagIds),
    rank: rank === null || rank.negate ? null : only(rank.rankIds),
  }
}

/** The filter with one choice in place of the last of its kind, or with none of that kind. */
export function withChoice(read: ReadRules, choice: ChoiceRule | ChoiceRule['kind']): SoldierFilter {
  const held = read.kind === 'rules' ? read.filter : NO_RULES
  const kind = typeof choice === 'string' ? choice : choice.kind
  const rest = held.rules.filter((rule) => rule.kind !== kind)
  return { ...held, rules: typeof choice === 'string' ? rest : [...rest, choice] }
}

export interface BoardChoices extends Chosen {
  /** Who is present today, or who is away; NULL for everyone. */
  readonly presence: DayPresence | null
  /** NULL takes the condition out. */
  setTag(tag: TagId | null): void
  setRank(rank: CommandRankId | null): void
  setPresence(presence: DayPresence | null): void
}

export function useBoardChoices(): BoardChoices {
  const { rules, setRules } = useViewFilter()
  const { presence = null } = useWorkspaceSearch()
  const change = useChangeSearch()
  const chosen = useMemo(() => chosenOf(rules), [rules])
  const setTag = useCallback(
    (tag: TagId | null) => {
      setRules(withChoice(rules, tag === null ? 'tag' : { kind: 'tag', negate: false, tagIds: [tag] }))
    },
    [rules, setRules],
  )
  const setRank = useCallback(
    (rank: CommandRankId | null) => {
      setRules(withChoice(rules, rank === null ? 'rank' : { kind: 'rank', negate: false, rankIds: [rank] }))
    },
    [rules, setRules],
  )
  const setPresence = useCallback(
    (next: DayPresence | null) => {
      change({ presence: next ?? undefined })
    },
    [change],
  )
  return useMemo(() => ({ ...chosen, presence, setTag, setRank, setPresence }), [chosen, presence, setTag, setRank, setPresence])
}
