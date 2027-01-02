import { ChevronDown } from 'lucide-react'
import { useId, useRef, type ReactNode } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { useRowList, useUnfolded } from '../../../board/day/openRow'

// A row that opens in its place, as a request does (D-517): one at a time, and its name stays above what it opens.

const CHEVRON = 20

export interface OpeningRowProps {
  readonly id: string
  /** What the row says, open or not. */
  readonly head: (open: boolean) => ReactNode
  /** As tall as a person's row, or as a line of settings. */
  readonly tall?: boolean
  readonly children: ReactNode
}

export function OpeningRow({ id, head, tall = false, children }: OpeningRowProps) {
  const list = useRowList()
  const box = useRef<HTMLLIElement>(null)
  const panel = useId()
  const open = list.open === id
  const { shown, folding } = useUnfolded(open)
  return (
    <li ref={box} className="border-b border-divider last:border-b-0">
      <AriaButton
        aria-expanded={open}
        {...(shown ? { 'aria-controls': panel } : {})}
        onPress={() => {
          list.toggle(id, box.current)
        }}
        className={`flex w-full min-w-none cursor-pointer items-center gap-md rounded-control px-sm text-start outline-focus -outline-offset-2 data-focus-visible:outline-2 data-pressed:bg-board-away ${tall ? 'min-h-action' : 'min-h-tab'}`}
      >
        {head(open)}
        <ChevronDown aria-hidden size={CHEVRON} strokeWidth={2.2} className={`shrink-0 text-text-faint transition-transform duration-drawer ease-standard motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </AriaButton>
      {shown ? (
        <div id={panel} data-unfold className="unfold" inert={folding} {...(folding ? { 'data-folding': '' } : {})}>
          <div>{children}</div>
        </div>
      ) : null}
    </li>
  )
}
