import { SHELL, type ViewId } from '@config'
import { t } from '@i18n'
import { useOverlayLayer } from '@logic'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useEscape } from '../../board/escape'
import { viewMeta } from '../../board/views'

// The views over a held board tab (D-566): a column just above the finger, each with its sign and its name and nothing around
// them, in places that never change, from the thumb up. What is behind melts a little, under them alone.

const ICON = 22
const STROKE = { active: 2.4, idle: 1.9 } as const

type Place = CSSProperties & Record<'--up', string>

export interface ViewColumnProps {
  readonly views: readonly ViewId[]
  /** The view in sight; NULL over another screen. */
  readonly current: ViewId | null
  /** The one the finger points at. */
  readonly pointed: ViewId | null
  readonly onPick: (view: ViewId) => void
  readonly onClose: () => void
  /** A press anywhere else, which closes them too. */
  readonly onOutside: (event: PointerEvent) => void
}

export function ViewColumn({ views, current, pointed, onPick, onClose, onOutside }: ViewColumnProps) {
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
  return (
    <div ref={column} role="group" aria-label={t('workspace.view')} className="view-column pointer-events-auto">
      <span aria-hidden className="view-veil" style={{ height: firstPx + views.length * stepPx }} />
      {views.map((id, index) => {
        const { Icon, labelKey } = viewMeta(id)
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
