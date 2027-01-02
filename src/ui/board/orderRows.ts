import { BOARD_GROUP_KEYS, DEFAULT_SORT_ORDER, FEATURE_IDS, type BoardGroupKey, type BoardSortKey } from '@config'
import { t, type I18nKey } from '@i18n'
import { useBoardGrouping, useFeature, useSortRules, type BoardGrouping, type SortRule } from '@logic'
import type { OptionRow } from '../kit/OptionsMenu'
import { useBuilderOpen } from '../shell/builderOpen'
import { useBoardView } from './views'

// The order and the groups of a board's rows, each a row of its options (D-480).

const SEPARATOR = ' · '

/** The sorts the menu offers (§3): the most senior first, by name, the most days away first. */
const SORT_CHOICES: readonly BoardSortKey[] = ['name', 'seniority', 'absent']
/** A phone's (D-511, G9): by name first, and who is present as a sort. */
const PHONE_SORT_CHOICES: readonly BoardSortKey[] = ['name', 'present', 'absent', 'seniority']
/** Where a sort is one choice alone (D-558): by name, or by rank. */
const PLAIN_SORT_CHOICES: readonly BoardSortKey[] = ['name', 'rank']
const NO_CHIPS: readonly never[] = []
const SORT_LABELS: Record<BoardSortKey, I18nKey> = {
  name: 'workspace.sortKeys.name',
  rank: 'workspace.sortKeys.rank',
  seniority: 'workspace.sortKeys.seniority',
  unit: 'workspace.sortKeys.unit',
  absent: 'workspace.sortKeys.absent',
  present: 'workspace.sortKeys.present',
}
const GROUP_LABELS: Record<BoardGroupKey, I18nKey> = {
  none: 'board.empty',
  unit: 'workspace.groupKeys.unit',
  rank: 'workspace.groupKeys.rank',
}
const CATEGORY = 'category:'

function groupKeyOf(grouping: BoardGrouping): string {
  return 'key' in grouping ? grouping.key : `${CATEGORY}${grouping.category}`
}

/** The one rule a choice of the menu writes, or NULL when the rules are more than a choice says. */
function sortChoiceOf(rules: readonly SortRule[]): BoardSortKey | null {
  const [first, ...rest] = rules
  if (first === undefined || rest.length > 0 || !('key' in first) || first.order !== DEFAULT_SORT_ORDER[first.key]) return null
  return first.key
}

function useSortRow(offered: readonly BoardSortKey[], builds: boolean): OptionRow {
  const sort = useSortRules()
  const builder = useBuilderOpen()
  const choice = sortChoiceOf(sort.rules)
  const value = choice === null ? t('board.customSort') : t(SORT_LABELS[choice])
  return {
    key: 'sort',
    labelKey: 'board.sort',
    value,
    changed: sort.changed,
    chips: sort.changed ? [{ key: 'sort', text: [t('board.sort'), value].join(SEPARATOR), reset: sort.reset }] : NO_CHIPS,
    choices: {
      selected: choice,
      options: offered.map((key) => ({ key, label: t(SORT_LABELS[key]) })),
      onChange: (key) => {
        const picked = offered.find((candidate) => candidate === key)
        if (picked !== undefined) sort.set([{ key: picked, order: DEFAULT_SORT_ORDER[picked] }])
      },
    },
    actions: !builds ? [] : [
      {
        key: 'more',
        label: t('board.sortMore'),
        detail: t('board.sortMoreDetail'),
        onPress: () => {
          builder.open({ kind: 'all' })
        },
      },
    ],
  }
}

function useGroupRow(): OptionRow | null {
  const grouping = useBoardGrouping()
  if (grouping.grouping === null) return null
  const shown = grouping.unavailable ?? grouping.grouping
  const category = 'category' in shown ? grouping.categories.find((candidate) => candidate.id === shown.category) : undefined
  const value =
    grouping.unavailable !== null ? t('filters.unavailable') : 'key' in shown ? t(GROUP_LABELS[shown.key]) : (category?.name ?? t('filters.unavailable'))
  return {
    key: 'group',
    labelKey: 'board.group',
    value,
    changed: grouping.changed,
    chips: grouping.changed ? [{ key: 'group', text: [t('board.group'), value].join(SEPARATOR), reset: grouping.reset }] : NO_CHIPS,
    choices: {
      selected: groupKeyOf(shown),
      options: [
        ...BOARD_GROUP_KEYS.map((key) => ({ key, label: t(GROUP_LABELS[key]) })),
        ...grouping.categories.map((one) => ({ key: groupKeyOf({ category: one.id }), label: one.name })),
      ],
      onChange: (key) => {
        const picked = BOARD_GROUP_KEYS.find((candidate) => candidate === key)
        if (picked !== undefined) {
          grouping.set({ key: picked })
          return
        }
        const one = grouping.categories.find((candidate) => groupKeyOf({ category: candidate.id }) === key)
        if (one !== undefined) grouping.set({ category: one.id })
      },
    },
  }
}

/** The order, and the groups once what they can be is read. `phone` is the new board of a phone, whose timeline alone has rows to order. */
export function useOrderRows(phone: boolean): readonly OptionRow[] {
  const builds = useFeature(FEATURE_IDS.ruleBuilder)
  const { view } = useBoardView()
  const sort = useSortRow(!builds ? PLAIN_SORT_CHOICES : phone ? PHONE_SORT_CHOICES : SORT_CHOICES, builds)
  const group = useGroupRow()
  if (phone && view !== 'timeline') return NO_CHIPS
  return group === null ? [sort] : [sort, group]
}
