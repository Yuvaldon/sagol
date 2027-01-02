import type { EnvIssue } from '@config'
import type { AppError } from '@contracts'
import { t } from '@i18n'
import { envIssueKey, errorKey } from '../errors/messages'
import { Bison } from '../kit/Bison'
import { CenteredSheet } from '../patterns/Sheet'
import { Button } from '../primitives/Button'

/** The app on its way (D-548): the emblem, with a light that passes through it, once the wait is a real one and never for a moment. */
export function LoadingScreen() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas frame-safe-lg">
      <div className="late-in w-chart-node">
        <Bison look="loading" />
      </div>
      <p role="status" className="sr-only">
        {t('app.loading')}
      </p>
    </main>
  )
}

export function FailureScreen({ error }: { readonly error: AppError }) {
  return (
    <CenteredSheet titleKey="failure.title">
      <p role="alert" className="text-name">
        {t(errorKey(error))}
      </p>
      <Button
        onPress={() => {
          location.reload()
        }}
      >
        {t('failure.retry')}
      </Button>
    </CenteredSheet>
  )
}

/** A remote build without a network (D-185): says so, and the app starts by itself when the network returns. */
export function OfflineScreen({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <CenteredSheet titleKey="offline.title" hintKey="offline.hint">
      <Button onPress={onRetry}>{t('offline.retry')}</Button>
    </CenteredSheet>
  )
}

/** The env is invalid: every problem, by variable (D-074, D-207). */
export function StartupFailureScreen({ issues }: { readonly issues: readonly EnvIssue[] }) {
  return (
    <CenteredSheet titleKey="startup.title" hintKey="startup.hint">
      <div role="alert">
        <ul className="flex flex-col gap-xs text-name">
          {issues.map((issue) => (
            <li key={issue.variable} className="flex flex-wrap items-baseline gap-sm">
              <code dir="ltr">{issue.variable}</code>
              <span className="text-text-muted">{t(envIssueKey(issue.code))}</span>
            </li>
          ))}
        </ul>
      </div>
    </CenteredSheet>
  )
}
