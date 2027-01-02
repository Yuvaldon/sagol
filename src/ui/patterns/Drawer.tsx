import { t, type I18nKey } from '@i18n'
import { useRef, useState, type ReactNode } from 'react'
import { BottomSheet } from './BottomSheet'
import { DrawerFrame } from './DrawerFrame'
import { DrawerWidthContext } from './drawerWidth'
import { useFloats } from './floats'
import { useIsDesktop } from './media'
import { SidePanel } from './SidePanel'

// The floating surface every management module opens in (D-023, D-092): the side panel on a wide screen (D-460,
// D-491), and below it a bottom sheet that a finger drags from anywhere on it, down to close (D-500). Escape and the
// close button close both, and the sheet's scrim too, each sliding it out first. What is open lives in the URL, so the
// caller decides.

/** The sheet's one stop. */
const SHEET_STOPS = ['max-h-sheet-height'] as const
const ONE_STOP = () => undefined

export interface DrawerProps {
  readonly titleKey: I18nKey
  readonly onClose: () => void
  /** Under the title, outside the scrolling body. */
  readonly header?: ReactNode
  readonly children: ReactNode
  /** What is open lives in the URL, as a module panel's does, so the panel's entry is the drawer's (D-332, D-337). */
  readonly inUrl?: boolean
}

export function Drawer(props: DrawerProps) {
  const desktop = useIsDesktop()
  const [wide, setWide] = useState(false)
  if (desktop) {
    return (
      <SidePanel onClose={props.onClose} inUrl={props.inUrl ?? false} wide={wide} className="glass-drawer">
        <Contents {...props} onWide={setWide} />
      </SidePanel>
    )
  }
  return <Sheet {...props} />
}

/** What the drawer holds, the same in the sheet and in the side panel. */
function Contents({ titleKey, onClose, header, children, onWide }: DrawerProps & { readonly onWide: (wide: boolean) => void }) {
  return (
    <DrawerFrame title={t(titleKey)} header={header} onClose={onClose}>
      <DrawerWidthContext.Provider value={onWide}>{children}</DrawerWidthContext.Provider>
    </DrawerFrame>
  )
}

/** The phone's sheet from the bottom, as wide as the screen. */
function Sheet(props: DrawerProps) {
  const { onClose, inUrl = false } = props
  const dialog = useRef<HTMLElement>(null)
  const floats = useFloats()
  return (
    <BottomSheet inUrl={inUrl} onClose={onClose} stops={SHEET_STOPS} stop={0} onStop={ONE_STOP} dialog={dialog}>
      {/* The grip shows the sheet moves; the whole sheet drags. */}
      {floats ? null : (
        <div aria-hidden className="flex h-xl shrink-0 cursor-grab items-center justify-center">
          <span className="h-xs w-grip rounded-pill bg-line" />
        </div>
      )}
      <Contents {...props} onWide={NO_WIDE} />
    </BottomSheet>
  )
}

/** Below a wide screen the sheet is already as wide as the screen. */
const NO_WIDE = () => undefined
