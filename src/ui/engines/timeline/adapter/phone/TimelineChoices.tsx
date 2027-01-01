import { BOARD, DATE_WINDOW, ROW_SIZES, type RowSize } from '@config'
import { t, type I18nKey } from '@i18n'
import { Radio, RadioGroup } from 'react-aria-components'

// What the timeline adds to a phone's options (D-511, G3 and G7): three days, a week or two in sight, the plain way to what
// two fingers do, and the three heights of a row, each a drawing of the rows it gives and one word.

const FOCUS = 'outline-focus -outline-offset-2 data-focus-visible:outline-2'

const SIZE_KEYS: Readonly<Record<RowSize, I18nKey>> = {
  dense: 'board.rowSizes.dense',
  regular: 'board.rowSizes.regular',
  roomy: 'board.rowSizes.roomy',
}

/** The drawing's box, and what stands on each of its three rows: a name and a bar. */
const ART = { width: 54, height: 42, names: [13, 16, 14], bars: [{ from: 0, wide: 22 }, { from: 12, wide: 22 }, { from: 0, wide: 34 }] } as const
const NAME_HEIGHT = 2.5
/** A drawn row, as a share of the real one. */
const SCALE = 0.32

function Drawing({ size }: { readonly size: RowSize }) {
  const { rowPx, barPx } = BOARD.phone.rows[size]
  const step = rowPx * SCALE
  const bar = barPx * SCALE
  const top = ART.height - ART.names.length * step + (step - bar)
  return (
    <svg aria-hidden viewBox={`0 0 ${String(ART.width)} ${String(ART.height)}`} width={ART.width} height={ART.height} fill="currentColor">
      {ART.names.map((wide, row) => {
        const y = top + row * step
        const drawn = ART.bars[row]
        return (
          <g key={wide}>
            <rect x={ART.width - wide} y={y + bar / 2 - NAME_HEIGHT / 2} width={wide} height={NAME_HEIGHT} rx={NAME_HEIGHT / 2} />
            {drawn === undefined ? null : <rect className="fill-board-present" x={drawn.from} y={y} width={drawn.wide} height={bar} rx={bar / 2} />}
          </g>
        )
      })}
    </svg>
  )
}

export interface TimelineChoicesProps {
  /** The days in sight. */
  readonly count: number
  readonly onCount: (count: number) => void
  readonly size: RowSize
  readonly onSize: (size: RowSize) => void
}

const SPANS = [
  { days: BOARD.phone.closestDays, labelKey: 'workspace.ranges.three_days' },
  { days: DATE_WINDOW.days, labelKey: 'workspace.ranges.week' },
  { days: BOARD.phone.days, labelKey: 'workspace.ranges.two_weeks' },
] as const

export function TimelineChoices({ count, onCount, size, onSize }: TimelineChoicesProps) {
  return (
    <>
      <RadioGroup
        aria-label={t('board.range')}
        value={String(count)}
        onChange={(key) => {
          onCount(Number(key))
        }}
        className="mx-xs grid grid-cols-3 rounded-full bg-inner"
      >
        {SPANS.map(({ days, labelKey }) => (
          <Radio
            key={days}
            value={String(days)}
            className={`flex min-h-touch cursor-pointer items-center justify-center rounded-full text-body text-text data-selected:bg-text data-selected:font-bold data-selected:text-canvas ${FOCUS}`}
          >
            {t(labelKey)}
          </Radio>
        ))}
      </RadioGroup>
      <RadioGroup
        aria-label={t('board.rowSize')}
        value={size}
        onChange={(key) => {
          const picked = ROW_SIZES.find((candidate) => candidate === key)
          if (picked !== undefined) onSize(picked)
        }}
        className="grid grid-cols-3 gap-xs px-xs"
      >
        {ROW_SIZES.map((id) => (
          <Radio
            key={id}
            value={id}
            className={`flex cursor-pointer flex-col items-center justify-end gap-snug rounded-control pt-sm pb-snug text-small text-text-muted data-pressed:bg-inner data-selected:bg-inner data-selected:text-text ${FOCUS}`}
          >
            <Drawing size={id} />
            {t(SIZE_KEYS[id])}
          </Radio>
        ))}
      </RadioGroup>
    </>
  )
}
