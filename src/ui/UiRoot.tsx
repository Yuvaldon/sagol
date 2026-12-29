import './theme/tailwind.css'
import { DATE_LOCALE } from '@config'
import { t } from '@i18n'
import type { ReactNode } from 'react'
import { I18nProvider } from 'react-aria-components'

interface UiRootProps {
  readonly children: ReactNode
  /** The deploy is staging (production by default): the staging title (D-300, D-506). */
  readonly staging?: boolean
}

/** What every screen stands on: the theme, the document title, and RTL for React Aria. */
export function UiRoot({ children, staging = false }: UiRootProps) {
  return (
    <I18nProvider locale={DATE_LOCALE}>
      <title>{staging ? t('app.stagingName') : t('app.name')}</title>
      {children}
    </I18nProvider>
  )
}
