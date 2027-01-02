import { createPortal } from 'react-dom'
import { Button, type ButtonProps } from '../primitives/Button'
import { useDrawerEnds } from './drawerFoot'

/**
 * The one main action of a drawer (D-545): as wide as the drawer, at its foot. It has no "ביטול" beside it, since ✕ closes the
 * drawer. Outside a drawer it stands where it is written.
 */
export function DrawerAction(props: Omit<ButtonProps, 'variant'>) {
  const ends = useDrawerEnds()
  const button = <Button {...props} variant="wide" />
  if (ends === null) return button
  return ends.foot === null ? null : createPortal(button, ends.foot)
}
