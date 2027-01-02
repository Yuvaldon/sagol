import type { Tag } from '@contracts'
import { t } from '@i18n'
import { NO_GROUPING, UNIT_GROUPING, useTags, type BoardGrouping, type PeopleList, type PeopleOption, type PeopleViewState } from '@logic'
import type { OptionRow } from '../../kit/OptionsMenu'

// The options of the people (D-536): their order, whose last choice is today's report, the groups, one tag, and those who are
// not active. The same menu, and the same words, as a board's.

const CATEGORY = 'category:'
const EVERY = 'every'
const REPORT = 'report'
const SEPARATOR = ' · '
const NO_TAGS: readonly Tag[] = []

function groupKeyOf(grouping: BoardGrouping): string {
  return 'key' in grouping ? grouping.key : `${CATEGORY}${grouping.category}`
}

/** The option as a capsule under the head, while it is other than what the list starts with (D-577). */
export function peopleChips(view: PeopleViewState, option: PeopleOption, text: string): Pick<OptionRow, 'changed' | 'chips'> {
  if (!view.changed.has(option)) return { changed: false }
  const reset = () => {
    view.reset(option)
  }
  return { changed: true, chips: [{ key: option, text, reset }] }
}

export function usePeopleOptions(view: PeopleViewState, list: PeopleList | null): readonly OptionRow[] {
  const tags = useTags()
  const live = (tags.status === 'ready' ? tags.value : NO_TAGS).filter((tag) => tag.archived_at === null)
  const sorts = [
    { key: 'name', label: t('manage.people.sortName') },
    { key: 'rank', label: t('manage.people.sortRank') },
    { key: REPORT, label: t('screens.sortReport'), detail: t('screens.report') },
  ]
  const sorted = view.report ? REPORT : view.sort
  const order = sorts.find((choice) => choice.key === sorted)?.label ?? ''
  const sort: OptionRow = {
    key: 'sort',
    labelKey: 'manage.people.sort',
    value: order,
    ...peopleChips(view, 'sort', [t('manage.people.sort'), order].join(SEPARATOR)),
    choices: {
      selected: sorted,
      options: sorts,
      onChange: (key) => {
        if (key === REPORT) view.setReport(true)
        else view.setSort(key === 'rank' ? 'rank' : 'name')
      },
    },
  }
  // The report has an order and groups of its own.
  if (view.report) return [sort]
  const groupings: readonly { readonly grouping: BoardGrouping; readonly label: string }[] = [
    { grouping: NO_GROUPING, label: t('workspace.groupKeys.none') },
    { grouping: UNIT_GROUPING, label: t('workspace.groupKeys.unit') },
    { grouping: { key: 'rank' }, label: t('workspace.groupKeys.rank') },
    ...(list?.categories ?? []).map((category) => ({ grouping: { category: category.id }, label: category.name })),
  ]
  const applied = list?.grouping ?? NO_GROUPING
  const groups = groupings.find((choice) => groupKeyOf(choice.grouping) === groupKeyOf(applied))?.label ?? ''
  const group: OptionRow = {
    key: 'group',
    labelKey: 'manage.people.group',
    value: groups,
    ...peopleChips(view, 'group', [t('manage.people.group'), groups].join(SEPARATOR)),
    choices: {
      selected: groupKeyOf(applied),
      options: groupings.map((choice) => ({ key: groupKeyOf(choice.grouping), label: choice.label })),
      onChange: (key) => {
        const choice = groupings.find((candidate) => groupKeyOf(candidate.grouping) === key)
        if (choice !== undefined) view.setGroup(choice.grouping)
      },
    },
  }
  const held = live.find((candidate) => candidate.id === view.tag)?.name
  const tag: OptionRow = {
    key: 'tag',
    labelKey: 'screens.tag',
    value: held ?? t('screens.everyTag'),
    ...peopleChips(view, 'tag', held ?? t('filters.unavailable')),
    choices: {
      selected: view.tag ?? EVERY,
      options: [{ key: EVERY, label: t('screens.everyTag') }, ...live.map((candidate) => ({ key: candidate.id, label: candidate.name }))],
      onChange: (key) => {
        view.setTag(live.find((candidate) => candidate.id === key)?.id ?? null)
      },
    },
  }
  const shown = (on: boolean) => t(on ? 'manage.people.shown' : 'manage.people.hidden')
  const inactive: OptionRow = {
    key: 'inactive',
    labelKey: 'manage.people.inactive',
    value: shown(view.inactive),
    ...peopleChips(view, 'inactive', t('manage.people.inactive')),
    choices: {
      selected: view.inactive ? 'shown' : 'hidden',
      options: [
        { key: 'hidden', label: shown(false) },
        { key: 'shown', label: shown(true) },
      ],
      onChange: (key) => {
        view.setInactive(key === 'shown')
      },
    },
  }
  return [sort, group, ...(live.length === 0 ? [] : [tag]), inactive]
}
