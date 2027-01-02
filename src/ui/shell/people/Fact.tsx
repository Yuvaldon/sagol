import { t, type I18nKey } from '@i18n'
import type { ReactNode } from 'react'

/** One thing that is known of a person (D-547): its name, and across from it what it is. */
export function Fact({ labelKey, children }: { readonly labelKey: I18nKey; readonly children: ReactNode }) {
  return (
    <div className="flex min-h-touch items-center justify-between gap-md px-sm">
      <span className="shrink-0 text-body text-text-muted">{t(labelKey)}</span>
      {children}
    </div>
  )
}
