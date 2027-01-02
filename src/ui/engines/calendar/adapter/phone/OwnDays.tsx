import { MOTION, OWN_RESTS, type OwnRest } from '@config'
import { t, type I18nKey } from '@i18n'
import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Radio, RadioGroup } from 'react-aria-components'
import { OwnContext, OwnTurnContext, type Own, type Written } from './ownShown'

// One's own presence on a day, in one element for both calendars (D-592): the whole ground of the day on one's own, and over everyone's what is left
// of it at rest.

export interface OwnDaysProps extends Omit<Own, 'left'> {
  readonly written: Written
  /** One of the reader's two calendars, which open from one another; another soldier's does not. */
  readonly turns: boolean
  readonly children: ReactNode
}

/** Around a calendar: what its days need of one's own presence, and of the calendar it came after. */
export function OwnDays({ days, rest, open, written, turns, children }: OwnDaysProps) {
  const place = useContext(OwnTurnContext)
  const turn = turns ? place : null
  const [left, setLeft] = useState(() => turn?.leftFor(open) ?? null)
  useEffect(() => {
    // Once the movement is over, and not in its last frames: what it leaves is drawn anew.
    const over = setTimeout(() => {
      setLeft(null)
    }, MOTION.rollMs + MOTION.uiMs)
    return () => {
      clearTimeout(over)
    }
  }, [])
  useEffect(() => turn?.shows(open, written), [turn, open, written])
  const own = useMemo(() => ({ days, rest, open, left }), [days, rest, open, left])
  return <OwnContext value={own}>{children}</OwnContext>
}

export function OwnDay({ rest, open, rolls }: { readonly rest: OwnRest; readonly open: boolean; /** It has just come from the other calendar. */ readonly rolls: boolean }) {
  return <span data-own-day={rest} data-open={open} data-rolls={rolls || undefined} className="own-day absolute inset-x-none" />
}

const REST_KEYS: Readonly<Record<OwnRest, I18nKey>> = { strip: 'board.ownRests.strip', under: 'board.ownRests.under', head: 'board.ownRests.head' }
/** The number on the small day of each choice. */
const SAMPLE = '12'

/** The three places it can rest in, each a small day and no word (D-592). */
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
