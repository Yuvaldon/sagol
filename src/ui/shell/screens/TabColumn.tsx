import { SHELL } from '@config'
import { t, type I18nKey } from '@i18n'
import { useOverlayLayer } from '@logic'
import type { LucideIcon } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useEscape } from '../../board/escape'

// What a held tab opens over itself (D-566, D-597), the views or the lists: a column just above the finger, each with its sign and its name and
// nothing around them, in places that never change, from the thumb up. What is behind melts a little, under them alone.

const ICON = 22
const STROKE = { active: 2.4, idle: 1.9 } as const

type Place = CSSProperties & Record<'--up', string>
type Over = CSSProperties & Record<'--tab', number>

export interface TabRow<Id extends string> {
  readonly id: Id
  readonly Icon: LucideIcon
  readonly labelKey: I18nKey
}

export interface TabColumnProps<Id extends string> {
  /** What they are, for who hears them. */
  readonly labelKey: I18nKey
  /** Which of the bar's tabs they stand over, from its start. */
  readonly tab: number
  readonly rows: readonly TabRow<Id>[]
  /** The one in sight; NULL over another screen. */
  readonly current: Id | null
  /** The one the finger points at. */
  readonly pointed: Id | null
  readonly onPick: (picked: Id) => void
  readonly onClose: () => void
  /** A press anywhere else, which closes them too. */
  readonly onOutside: (event: PointerEvent) => void
}

export function TabColumn<Id extends string>({ labelKey: nameKey, tab, rows, current, pointed, onPick, onClose, onOutside }: TabColumnProps<Id>) {
  const column = useRef<HTMLDivElement>(null)
  useOverlayLayer(true, onClose)
  useEscape(true, onClose)
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && column.current?.contains(event.target) === true) return
      onOutside(event)
    }
    // On its way down: a button keeps a press to itself on its way up.
    document.addEventListener('pointerdown', outside, true)
    return () => {
      document.removeEventListener('pointerdown', outside, true)
    }
  }, [onOutside])
  const { firstPx, stepPx } = SHELL.views
  const over: Over = { '--tab': tab }
  return (
    <div ref={column} role="group" aria-label={t(nameKey)} style={over} className="view-column pointer-events-auto">
      <span aria-hidden className="view-veil" style={{ height: firstPx + rows.length * stepPx }} />
      {rows.map(({ id, Icon, labelKey }, index) => {
        const inSight = id === current
        const place: Place = { '--up': `${String(firstPx + index * stepPx)}px` }
        return (
          <AriaButton
            key={id}
            aria-pressed={inSight}
            onPress={() => {
              onPick(id)
            }}
            style={place}
            className={`view-row group cursor-pointer whitespace-nowrap text-heading outline-none ${inSight ? 'font-extrabold text-action-solid' : 'font-medium text-text'}`}
          >
            <span aria-hidden data-press-shape="" data-pointed={id === pointed ? '' : undefined} className={`view-under group-data-focus-visible:outline-2 group-data-focus-visible:outline-focus group-data-pressed:bg-action-soft ${id === pointed ? 'bg-action-soft' : ''}`} />
            <Icon aria-hidden size={ICON} strokeWidth={inSight ? STROKE.active : STROKE.idle} className="relative shrink-0" />
            <span className="relative">{t(labelKey)}</span>
          </AriaButton>
        )
      })}
    </div>
  )
}
