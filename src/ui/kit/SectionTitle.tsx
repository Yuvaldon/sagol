import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

// The title of a part of a page (D-532), the same everywhere: a sign in a circle and bold words beside it, and space around
// them in place of a divider. The heading itself, and its level, are the page's.

const STROKE = 2.5

export interface SectionTitleProps {
  readonly Icon: LucideIcon
  /** The circle's own look, where a sign has a meaning of its own; the quiet ground otherwise. */
  readonly look?: string
  /** A part of a page, or a group inside a list of rows. */
  readonly size?: 'page' | 'list'
  /** On both, for a list whose heading goes with its rows. */
  readonly className?: string
  readonly children: ReactNode
}

const SIZES = {
  page: { sign: 'size-2xl', icon: 18, words: 'text-day font-bold' },
  list: { sign: 'size-xl', icon: 14, words: '' },
} as const

export function SectionTitle({ Icon, look = 'bg-board-away text-text', size = 'page', className = '', children }: SectionTitleProps) {
  const { sign, icon, words } = SIZES[size]
  return (
    <>
      <span aria-hidden className={`${className} relative inline-flex shrink-0 items-center justify-center rounded-full ${sign} ${look}`}>
        <Icon size={icon} strokeWidth={STROKE} />
      </span>
      <span className={`${className} ${words}`}>{children}</span>
    </>
  )
}
