import { FEATURE_IDS, type RangeKind, type ViewId } from '@config'
import type { CalendarDate, Deployment } from '@contracts'
import { t, type I18nKey } from '@i18n'
import {
  unitTreeRows,
  useBoardFilters,
  useBoardWindow,
  useDateWindow,
  useFeature,
  useSavedViews,
  useUnits,
  useViewFilter,
  useWorkspaceSearch,
} from '@logic'
import { Bookmark, Maximize2, Plus, SlidersHorizontal, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { OptionsMenu, type OptionAction, type OptionRow } from '../kit/OptionsMenu'
import { formatDate, formatDateRange } from '../patterns/dates'
import { useBuilderOpen } from '../shell/builderOpen'
import { useFocusMode } from '../shell/focusMode'
import { useScreens } from '../shell/screens/screens'
import { CustomRangeDialog } from '../shell/WindowNavigator'
import { useChoiceRows } from './choiceRows'
import { useConditions } from './conditions'
import { useOrderRows } from './orderRows'
import { ViewChoices } from './ViewChoices'

// The board's options (the handoff's board spec, §1.12 and §2; OI-386, D-480): the unit in sight, the range where a
// view has one to choose, the sort, the grouping and the filter, each a row with its value; after a divider, the saved
// views and focus mode. A sort, a grouping or a filter other than the default puts the dot on the menu's icon. What the
// rows do not hold (several sort rules, a field's operator) is one step on, in the builder; where that is out of sight, a tag,
// who is present and a rank are rows of their own (D-558).

const ICON = 20
const LARGE_ICON = 22
const ACTION_ICON = 18
const WORD = ' '

const RANGE_LABELS: Record<Exclude<RangeKind, 'rotation'>, I18nKey> = {
  day: 'workspace.ranges.day',
  week: 'workspace.ranges.week',
  two_weeks: 'workspace.ranges.two_weeks',
  four_weeks: 'workspace.ranges.four_weeks',
  month: 'workspace.ranges.month',
}

/** The ranges a timeline offers (§3: week, month, rotation and a custom range; no two or four weeks). */
const RANGE_CHOICES = ['week', 'month'] as const
const ROTATION = 'rotation:'
const CUSTOM = 'custom'
const ORGANIZATION = 'organization'

function rotationDates(rotation: Deployment): string {
  return rotation.end_date === null ? formatDate(rotation.start_date, 'dayMonth') : formatDateRange(rotation.start_date, rotation.end_date)
}

function useUnitRow(): OptionRow | null {
  const units = useUnits()
  const { unit, selectUnit } = useViewFilter()
  const rows = useMemo(() => (units.status === 'ready' ? unitTreeRows(units.value) : []), [units])
  // One unit in sight is the only scope there is: nothing to choose (D-173, D-076).
  if (rows.length < 2) return null
  const roots = rows.filter((row) => row.depth === 0)
  const whole = roots.length === 1 && roots[0] !== undefined ? roots[0].unit.name : t('workspace.wholeOrganization')
  const selected = unit.kind === 'unit' ? unit.unitId : unit.kind === 'organization' ? ORGANIZATION : null
  const value =
    unit.kind === 'organization'
      ? whole
      : unit.kind === 'unit'
        ? (rows.find((row) => row.unit.id === unit.unitId)?.unit.name ?? t('workspace.unitUnavailable'))
        : t('workspace.otherFilter')
  return {
    key: 'unit',
    labelKey: 'board.unit',
    value,
    changed: false,
    choices: {
      selected,
      // The tree's depth shows as a quiet line of the units above, so the words stay whole.
      options: [
        { key: ORGANIZATION, label: whole },
        ...rows.filter((row) => !(roots.length === 1 && row.depth === 0)).map((row) => ({ key: row.unit.id, label: row.unit.name })),
      ],
      onChange: (key) => {
        if (key === ORGANIZATION) {
          selectUnit(null)
          return
        }
        const row = rows.find((candidate) => candidate.unit.id === key)
        if (row !== undefined) selectUnit(row.unit.id)
      },
    },
  }
}

function useRangeRow(view: ViewId, phone: boolean, onCustom: () => void): OptionRow | null {
  const { rotations, setRange, showRotation } = useDateWindow()
  // What the view shows, a phone's own week included, not only what the URL names.
  const { window } = useBoardWindow(view, phone)
  const { range } = useWorkspaceSearch()
  if (view !== 'timeline' && view !== 'table') return null
  const kind = window?.kind ?? range ?? 'week'
  const rotationLabel = rotations.length === 1 ? t('workspace.rotations') : null
  const newestFirst = rotations.toReversed()
  const selected =
    kind === 'rotation' && window?.rotationId !== null && window?.rotationId !== undefined
      ? `${ROTATION}${window.rotationId}`
      : kind === 'week' || kind === 'month'
        ? kind
        : null
  const value =
    kind === 'rotation'
      ? (rotations.find((rotation) => rotation.id === window?.rotationId)?.name ?? t('workspace.rotations'))
      : kind === 'custom'
        ? window === null
          ? t('workspace.customRange')
          : formatDateRange(window.from, window.to)
        : t(RANGE_LABELS[kind])
  return {
    key: 'range',
    labelKey: 'board.range',
    value,
    changed: false,
    choices: {
      selected,
      options: [
        ...RANGE_CHOICES.map((choice) => ({ key: choice, label: t(RANGE_LABELS[choice]) })),
        ...newestFirst.map((rotation) => ({ key: `${ROTATION}${rotation.id}`, label: rotationLabel ?? rotation.name, detail: rotationDates(rotation) })),
      ],
      onChange: (key) => {
        const rotation = rotations.find((candidate) => `${ROTATION}${candidate.id}` === key)
        if (rotation !== undefined) {
          showRotation(rotation.id)
          return
        }
        const choice = RANGE_CHOICES.find((candidate) => candidate === key)
        if (choice !== undefined) setRange(choice)
      },
    },
    actions: [{ key: CUSTOM, label: t('workspace.customRange'), onPress: onCustom }],
  }
}

function useFilterRow(): OptionRow {
  const conditions = useConditions()
  const { active, clearAll } = useBoardFilters()
  const builder = useBuilderOpen()
  const count = conditions.length
  const value = count === 0 ? t('board.empty') : count === 1 ? t('board.conditionsOne') : [String(count), t('board.conditions')].join(WORD)
  return {
    key: 'filter',
    labelKey: 'board.filter',
    value,
    changed: active,
    actions: [
      // A condition opens its rule in the builder; one the builder cannot show is only removed, here (D-131).
      ...conditions.map((condition) => {
        const { target } = condition
        return target === null
          ? { key: condition.key, label: [t('filters.remove'), condition.text].join(WORD), icon: <X aria-hidden size={ACTION_ICON} className="shrink-0 text-text-muted" />, onPress: condition.remove, stays: true }
          : {
              key: condition.key,
              label: condition.text,
              onPress: () => {
                builder.open(target)
              },
            }
      }),
      {
        key: 'add',
        label: t('board.addCondition'),
        icon: <Plus aria-hidden size={ACTION_ICON} className="shrink-0 text-text-muted" />,
        onPress: () => {
          builder.open({ kind: 'all' })
        },
      },
      ...(active
        ? [
            {
              key: 'clear',
              label: t('board.clearConditions'),
              icon: <X aria-hidden size={ACTION_ICON} className="shrink-0 text-text-muted" />,
              onPress: clearAll,
            },
          ]
        : []),
    ],
  }
}

export interface BoardOptionsProps {
  readonly view: ViewId
  readonly phone: boolean
  readonly onSavedViews: (() => void) | null
  /**
   * On the new board of a phone (D-511): what the view adds above the rows, or NULL for nothing. The views stand there
   * too, and the ranges do not: the timeline shows any number of days, and a month is the calendar's.
   */
  readonly phoneTop?: ReactNode
}

export function BoardOptions({ view, phone, onSavedViews, phoneTop }: BoardOptionsProps) {
  const onNewBoard = phoneTop !== undefined
  const [custom, setCustom] = useState<{ readonly from: CalendarDate; readonly to: CalendarDate } | null>(null)
  // "טווח אחר" starts from the days the view shows, a phone's own week included.
  const { window } = useBoardWindow(view, phone)
  const builds = useFeature(FEATURE_IDS.ruleBuilder)
  const focusMode = useFocusMode()
  const screens = useScreens()
  const saved = useSavedViews(view)
  const unit = useUnitRow()
  const range = useRangeRow(view, phone, () => {
    if (window !== null) setCustom({ from: window.from, to: window.to })
  })
  const ordered = useOrderRows(onNewBoard)
  const filter = useFilterRow()
  const choices = useChoiceRows()
  // One soldier's calendar shows them whatever the conditions say (D-536).
  const alone = screens !== null && screens.whose.person !== null
  const conditions = builds ? [filter] : alone ? [] : choices
  // The order and the groups are the timeline's rows; the other views of a phone have their own, and no range to choose.
  const rows = [unit, onNewBoard ? null : range, ...ordered, ...conditions].filter((row) => row !== null)
  // On a phone the pilot's two screens keep no views of one's own (D-536).
  const footer: OptionAction[] = [
    ...(onSavedViews === null || (screens !== null && phone)
      ? []
      : [
          {
            key: 'saved',
            label: t('board.savedViews'),
            detail: saved.current?.name ?? t('board.openSavedViews'),
            icon: <Bookmark aria-hidden size={ACTION_ICON} className="shrink-0 text-text-muted" />,
            onPress: onSavedViews,
          },
        ]),
    ...(focusMode.available && !focusMode.on
      ? [
          {
            key: 'focus',
            label: t('board.focus'),
            icon: <Maximize2 aria-hidden size={ACTION_ICON} className="shrink-0 text-text-muted" />,
            onPress: focusMode.enter,
          },
        ]
      : []),
  ]
  return (
    <>
      <OptionsMenu
        labelKey="board.options"
        icon={<SlidersHorizontal aria-hidden size={onNewBoard ? LARGE_ICON : ICON} />}
        rows={rows}
        footer={footer}
        large={onNewBoard}
        top={
          onNewBoard
            ? (close) => (
                <>
                  <ViewChoices onChosen={close} />
                  {phoneTop}
                </>
              )
            : undefined
        }
      />
      {custom === null ? null : (
        <CustomRangeDialog
          from={custom.from}
          to={custom.to}
          onClose={() => {
            setCustom(null)
          }}
        />
      )}
    </>
  )
}
