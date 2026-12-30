import { useId, type ReactNode } from 'react'
import { SectionTitle, type SectionTitleProps } from './SectionTitle'

// A part of a page (D-532): its title, what may be done with the part at the title's end, and what it holds.

export interface PagePartProps {
  readonly Icon: SectionTitleProps['Icon']
  readonly title: string
  readonly aside?: ReactNode
  readonly children: ReactNode
}

export function PagePart({ Icon, title, aside, children }: PagePartProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-md">
      <div className="flex min-h-touch items-center justify-between gap-sm">
        <h2 id={id} className="flex min-w-none items-center gap-cozy">
          <SectionTitle Icon={Icon}>{title}</SectionTitle>
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
