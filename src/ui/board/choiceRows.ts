import { t, type I18nKey } from '@i18n'
import { useBoardChoices, useCommandRanks, useTags, type DayPresence } from '@logic'
import type { OptionRow } from '../kit/OptionsMenu'

// The conditions of a board where the builder is out of sight (D-558): a tag, who is present, and a rank, each a row of the
// options with its choices ready made.

const EVERY = 'every'
const PRESENCE_LABELS: Readonly<Record<DayPresence, I18nKey>> = { present: 'board.presentToday', away: 'board.awayToday' }
const PRESENCES: readonly DayPresence[] = ['present', 'away']
const NO_ROWS: readonly never[] = []

interface Choice<Id extends string> {
  readonly key: string
  readonly labelKey: I18nKey
  readonly everyKey: I18nKey
  readonly chosen: Id | null
  readonly options: readonly { readonly id: Id; readonly label: string }[]
  readonly choose: (id: Id | null) => void
}

function rowOf<Id extends string>({ key, labelKey, everyKey, chosen, options, choose }: Choice<Id>): OptionRow {
  const value = chosen === null ? t(everyKey) : (options.find(({ id }) => id === chosen)?.label ?? t('filters.unavailable'))
  return {
    key,
    labelKey,
    value,
    changed: chosen !== null,
    chips:
      chosen === null
        ? NO_ROWS
        : [
            {
              key,
              text: value,
              reset: () => {
                choose(null)
              },
            },
          ],
    choices: {
      selected: chosen ?? EVERY,
      options: [{ key: EVERY, label: t(everyKey) }, ...options.map(({ id, label }) => ({ key: id, label }))],
      onChange: (picked) => {
        choose(options.find(({ id }) => id === picked)?.id ?? null)
      },
    },
  }
}

export function useChoiceRows(): readonly OptionRow[] {
  const { tag, rank, presence, setTag, setRank, setPresence } = useBoardChoices()
  const tags = useTags()
  const ranks = useCommandRanks()
  const live = <Row extends { readonly archived_at: string | null }>(rows: readonly Row[]) => rows.filter((row) => row.archived_at === null)
  const byTag = {
    key: 'tag',
    labelKey: 'screens.tag',
    everyKey: 'screens.everyTag',
    chosen: tag,
    options: live(tags.status === 'ready' ? tags.value : NO_ROWS).map(({ id, name }) => ({ id, label: name })),
    choose: setTag,
  } as const
  const byPresence = {
    key: 'presence',
    labelKey: 'board.presence',
    everyKey: 'board.everyone',
    chosen: presence,
    options: PRESENCES.map((id) => ({ id, label: t(PRESENCE_LABELS[id]) })),
    choose: setPresence,
  } as const
  const byRank = {
    key: 'rank',
    labelKey: 'screens.rank',
    everyKey: 'board.everyRank',
    chosen: rank,
    options: live(ranks.status === 'ready' ? ranks.value : NO_ROWS).map(({ id, title }) => ({ id, label: title })),
    choose: setRank,
  } as const
  // With none to choose from there is no row, unless one is chosen that is gone.
  return [
    ...(byTag.options.length === 0 && tag === null ? [] : [rowOf(byTag)]),
    rowOf(byPresence),
    ...(byRank.options.length === 0 && rank === null ? [] : [rowOf(byRank)]),
  ]
}
