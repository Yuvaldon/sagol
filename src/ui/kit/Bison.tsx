// The company's emblem (D-548), one shape in every place it stands. It says nothing by itself: what it stands for is said in
// words beside it, or to a screen reader.

export type BisonLook = 'flat' | 'living' | 'loading'

const LOOKS: Readonly<Record<BisonLook, string>> = { flat: 'bison', living: 'bison bison-living', loading: 'bison bison-loading' }

/** The emblem where an icon stands (D-553). */
export function BisonIcon() {
  return <Bison className="icon-emblem" />
}

/** `flat` takes the color of the text around it. Its width is the place's; its height follows. */
export function Bison({ look = 'flat', className = 'w-full' }: { readonly look?: BisonLook; readonly className?: string }) {
  return <span aria-hidden className={`${LOOKS[look]} ${className}`} />
}
