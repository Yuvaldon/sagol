import { MOTION, OWN_RESTS, type OwnRest } from '@config'
import { t, type I18nKey } from '@i18n'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Radio, RadioGroup } from 'react-aria-components'
import { OwnContext, type Own, type Written } from './ownShown'

// A sketch, for pictures only. One's own presence on a day, in one element: open it is the whole ground of the day, as on one's own calendar, and at
// rest it is what is left of it over everyone's. Between the two calendars it rolls, and the leaves of the one that was left fade.

/** The calendar that was drawn last, and when it went; NULL while it is still drawn, as it is when the next one begins. */
let last: { readonly open: boolean; readonly written: Written; readonly went: number | null } | null = null
const SOON_MS = 1500

export function OwnDays({ days, rest, open, written, children }: Omit<Own, 'left'> & { readonly written: Written; readonly children: ReactNode }) {
  const [left, setLeft] = useState(() => (last !== null && last.open !== open && (last.went === null || performance.now() - last.went < SOON_MS) ? last.written : null))
  useEffect(() => {
    const over = setTimeout(() => {
      setLeft(null)
    }, MOTION.ownRollMs)
    return () => {
      clearTimeout(over)
    }
  }, [])
  useEffect(() => {
    const mine = { open, written, went: null }
    last = mine
    return () => {
      if (last === mine) last = { ...mine, went: performance.now() }
    }
  }, [open, written])
  const own = useMemo(() => ({ days, rest, open, left }), [days, rest, open, left])
  return <OwnContext value={own}>{children}</OwnContext>
}

export function OwnDay({ rest, open, rolls }: { readonly rest: OwnRest; readonly open: boolean; readonly rolls: boolean }) {
  return <span data-own-day={rest} data-open={open} data-rolls={rolls || undefined} className="own-day absolute inset-x-none" />
}

const REST_KEYS: Readonly<Record<OwnRest, I18nKey>> = { strip: 'board.ownRests.strip', under: 'board.ownRests.under', head: 'board.ownRests.head' }
const SAMPLE = '12'

export function OwnRestChoice({ rest, onRest }: { readonly rest: OwnRest; readonly onRest: (rest: OwnRest) => void }) {
  return (
    <RadioGroup
      aria-label={t('board.ownRest')}
      value={rest}
      onChange={(key) => {
        const picked = OWN_RESTS.find((candidate) => candidate === key)
        if (picked !== undefined) onRest(picked)
      }}
      className="grid grid-cols-3 gap-xs px-xs"
    >
      {OWN_RESTS.map((id) => (
        <Radio
          key={id}
          value={id}
          aria-label={t(REST_KEYS[id])}
          className="flex cursor-pointer items-center justify-center rounded-control py-sm outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-inner data-selected:bg-inner"
        >
          <span aria-hidden className="own-sample relative flex justify-center overflow-hidden rounded-chip bg-board-cell text-body shadow-rim text-text tabular-nums">
            <OwnDay rest={id} open={false} rolls={false} />
            <span className="cal-number relative inline-flex size-badge items-center justify-center">{SAMPLE}</span>
          </span>
        </Radio>
      ))}
    </RadioGroup>
  )
}
