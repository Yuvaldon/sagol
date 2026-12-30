import { t } from '@i18n'
import { X } from 'lucide-react'
import { useCallback, useRef, useState, type ReactNode } from 'react'
import { Button as AriaButton, Heading } from 'react-aria-components'
import { BottomSheet } from '../patterns/BottomSheet'
import { useDrawerClose } from '../patterns/drawerClose'
import { useFloats } from '../patterns/floats'
import { useIsDesktop } from '../patterns/media'
import { SidePanel } from '../patterns/SidePanel'
import { IconButton } from '../primitives/Button'
import { DrawerStopContext } from './drawerStop'

// The drawer of the new interface (D-454): glass over a dimmed screen, rising from the bottom to a stop. It opens at
// its half stop and grows to the full one; the handle is a real button, so the stop also changes by a tap or a key
// (D-458). A finger drags it from anywhere on it (D-500): up grows it, down shrinks it and then closes it, and a fling
// goes one stop on. Escape, the dim layer and ✕ close it, sliding it down first. On a wide screen it is the side panel
// (D-460, D-491), as the modules' drawer is, with no stops. Where the sheets of a phone float (D-521) it has none either.

const CLOSE_ICON = 18

export type Stop = 'half' | 'full'

/** The stops, smallest first, and the height class of each. */
const STOP_ORDER: readonly Stop[] = ['half', 'full']
const STOP_CLASSES = ['max-h-stop-half', 'max-h-sheet-height'] as const

export interface StopDrawerProps {
  /** The drawer's title, already in words: a day, a unit, a person. */
  readonly title: string
  /** Under the title: one quiet line. */
  readonly detail?: string | undefined
  readonly onClose: () => void
  /** The stop it opens at: half its height, or full for what is read at length. */
  readonly opensAt?: Stop
  /** What is open lives in the URL, as a module panel's does, so the panel's entry is the drawer's (D-332, D-337). */
  readonly inUrl?: boolean
  /** The drawer's own tools beside ✕, each on its circle: the pencil and "⋯" of a card (D-482). */
  readonly tools?: ReactNode
  readonly children: ReactNode
}

/** The drawer's head and its content, the same in the sheet and in the side panel. */
function Contents({ title, detail, onClose, tools, grow, children }: Pick<StopDrawerProps, 'title' | 'detail' | 'onClose' | 'tools' | 'children'> & { readonly grow: () => void }) {
  const close = useDrawerClose(onClose)
  const floats = useFloats()
  return (
    <>
      <header className={`flex shrink-0 items-center justify-between gap-sm pb-md ${floats ? 'pt-lg ps-xl pe-lg' : 'px-lg md:pt-lg'}`}>
        <div className="flex min-w-none flex-col">
          <Heading slot="title" level={2} className={`truncate font-bold ${floats ? 'text-day' : 'text-heading'}`}>
            {title}
          </Heading>
          {detail === undefined ? null : <p className="text-small text-text-muted tabular-nums">{detail}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-xs">
          {tools}
          {/* ✕ on its own white circle, as the package draws it. */}
          <IconButton labelKey="common.close" variant="circle" onPress={close}>
            <X aria-hidden size={CLOSE_ICON} />
          </IconButton>
        </div>
      </header>
      <div className="min-h-none overflow-y-auto px-lg pb-xl">
        <DrawerStopContext value={grow}>{children}</DrawerStopContext>
      </div>
    </>
  )
}

const NO_GROW = () => undefined

export function StopDrawer(props: StopDrawerProps) {
  const desktop = useIsDesktop()
  if (desktop) {
    return (
      <SidePanel onClose={props.onClose} inUrl={props.inUrl ?? false} className="glass-drawer">
        <Contents {...props} tools={props.tools ?? null} grow={NO_GROW} />
      </SidePanel>
    )
  }
  return <Sheet {...props} />
}

/** The phone's drawer: a sheet from the bottom, with its stops. */
function Sheet({ title, detail, onClose, opensAt = 'half', inUrl = false, tools = null, children }: StopDrawerProps) {
  const [stop, setStop] = useState<Stop>(opensAt)
  const floats = useFloats()
  const dialog = useRef<HTMLElement>(null)
  const grow = useCallback(() => {
    setStop('full')
  }, [])
  const onStop = useCallback((index: number) => {
    setStop(STOP_ORDER[index] ?? 'full')
  }, [])
  return (
    <BottomSheet inUrl={inUrl} onClose={onClose} stops={STOP_CLASSES} stop={STOP_ORDER.indexOf(stop)} onStop={onStop} dialog={dialog}>
      {floats ? null : (
      <div className="flex shrink-0 justify-center">
        <AriaButton
          aria-label={t(stop === 'half' ? 'kit.drawerGrow' : 'kit.drawerShrink')}
          aria-expanded={stop === 'full'}
          onPress={() => {
            setStop(stop === 'half' ? 'full' : 'half')
          }}
          className="flex h-touch w-action cursor-grab items-center justify-center rounded-full outline-focus -outline-offset-2 data-focus-visible:outline-2"
        >
          <span aria-hidden className="h-xs w-grip rounded-full bg-line" />
        </AriaButton>
      </div>
      )}
      <Contents title={title} detail={detail} onClose={onClose} tools={tools} grow={grow}>
        {children}
      </Contents>
    </BottomSheet>
  )
}
