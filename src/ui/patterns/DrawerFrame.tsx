import { ChevronRight, X } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Heading } from 'react-aria-components'
import { IconButton } from '../primitives/Button'
import { useDrawerClose } from './drawerClose'
import { DrawerFootContext, type DrawerEnds, type DrawerInside } from './drawerFoot'
import { DrawerScrollContext } from './drawerScroll'
import { useFloats } from './floats'

// What every drawer holds, in a phone's sheet and in the side panel alike (D-545): its title, its own tools beside ✕, a body
// that scrolls, and at the foot its one main action, which stays in sight. A form opened from a list in it has the way back
// to that list before its title.

const CLOSE_ICON = 18

export interface DrawerFrameProps {
  /** In words already: a day, a unit, a person, or the drawer's own name. */
  readonly title: string
  /** Under the title: one quiet line. */
  readonly detail?: string | undefined
  /** The drawer's own tools beside ✕. */
  readonly tools?: ReactNode
  /** Under the title, outside the scrolling body. */
  readonly header?: ReactNode
  readonly onClose: () => void
  readonly children: ReactNode
}

export function DrawerFrame({ title, detail, tools = null, header = null, onClose, children }: DrawerFrameProps) {
  const [body, setBody] = useState<HTMLElement | null>(null)
  const [foot, setFoot] = useState<HTMLElement | null>(null)
  const [inside, setInside] = useState<DrawerInside | null>(null)
  const ends = useMemo((): DrawerEnds => ({ foot, rename: setInside }), [foot])
  const close = useDrawerClose(onClose)
  const floats = useFloats()
  return (
    <>
      <header className={`flex shrink-0 flex-col gap-sm pb-md ${floats ? 'pt-lg ps-xl pe-lg' : 'px-lg md:pt-lg'}`}>
        <div className="flex items-center justify-between gap-sm">
          {inside === null || inside.back === null ? null : (
            <IconButton labelKey="common.back" variant="circle" onPress={inside.back}>
              <ChevronRight aria-hidden size={CLOSE_ICON} />
            </IconButton>
          )}
          <div className="flex min-w-none flex-1 flex-col">
            <Heading slot="title" level={2} className="truncate text-day font-bold">
              {inside?.title ?? title}
            </Heading>
            {detail === undefined || inside !== null ? null : <p className="text-small text-text-muted tabular-nums">{detail}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-xs">
            {tools}
            <IconButton labelKey="common.close" variant="circle" onPress={close}>
              <X aria-hidden size={CLOSE_ICON} />
            </IconButton>
          </div>
        </div>
        {header}
      </header>
      <DrawerFootContext value={ends}>
        <div ref={setBody} className="min-h-none overflow-y-auto px-lg pb-xl">
          <DrawerScrollContext.Provider value={body}>{children}</DrawerScrollContext.Provider>
        </div>
      </DrawerFootContext>
      <div ref={setFoot} className="flex shrink-0 flex-col gap-sm px-lg pb-lg empty:hidden" />
    </>
  )
}
