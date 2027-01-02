import { SHELL } from '@config'
import { Plus } from 'lucide-react'
import { Button as AriaButton } from 'react-aria-components'

// The capsule at the foot of the page, as the calendar's own (D-536): what a press adds, and a plus.

const PLUS = 24

export function FootCapsule({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  return (
    <AriaButton
      onPress={onPress}
      className="glass-bar w-3/4 max-w-drawer pointer-events-auto flex h-action cursor-pointer items-center justify-between gap-md rounded-full ps-xl pe-md text-start text-body text-text-muted outline-focus outline-offset-2 data-focus-visible:outline-2"
    >
      <span className="min-w-none truncate">{label}</span>
      <Plus aria-hidden size={PLUS} strokeWidth={SHELL.tabStroke.action} className="shrink-0 text-action-solid" />
    </AriaButton>
  )
}
