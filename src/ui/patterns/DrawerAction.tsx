import { createPortal } from 'react-dom'
import { Button, type ButtonProps } from '../primitives/Button'
import { useDrawerFoot } from './drawerFoot'

/**
 * The one main action of a drawer (D-545): as wide as the drawer, at its foot. It has no "ביטול" beside it, since ✕ closes the
 * drawer. Outside a drawer it stands where it is written.
 */
export function DrawerAction(props: Omit<ButtonProps, 'variant'>) {
  const foot = useDrawerFoot()
  const button = <Button {...props} variant="wide" />
  return foot === null ? button : createPortal(button, foot)
}
