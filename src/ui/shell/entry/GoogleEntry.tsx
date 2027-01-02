import { ENTRY } from '@config'
import type { AppError } from '@contracts'
import { t } from '@i18n'
import { useGoogleSignIn } from '@logic'
import { useState, type CSSProperties } from 'react'
import { Button as AriaButton } from 'react-aria-components'
import { errorKey } from '../../errors/messages'
import { EntryStage } from './EntryStage'
import { GoogleLogo } from './GoogleLogo'

const LOGO = 20
const RISES: CSSProperties & Record<'--rise', string> = { '--rise': `${String(ENTRY.riseMs)}ms` }

/** The way in (D-548): the emblem comes into focus, and then Google's button rises under it. */
export function GoogleEntry() {
  const { signIn, isPending } = useGoogleSignIn()
  const [failure, setFailure] = useState<AppError | null>(null)
  return (
    <EntryStage scene="home">
      <h1 className="sr-only">{t('signIn.title')}</h1>
      <div className="entry-foot entry-rise flex flex-col gap-md" style={RISES}>
        {failure === null ? null : (
          <p role="alert" className="text-center text-label text-status-rejected">
            {t(errorKey(failure))}
          </p>
        )}
        <AriaButton
          isDisabled={isPending}
          onPress={() => {
            setFailure(null)
            void signIn().then((result) => {
              if (!result.ok) setFailure(result.error)
            })
          }}
          className="google-button flex w-full cursor-pointer items-center justify-center gap-md rounded-full text-heading font-semibold outline-focus outline-offset-2 data-focus-visible:outline-2 data-pressed:opacity-90"
        >
          <GoogleLogo size={LOGO} />
          {t('signIn.google')}
        </AriaButton>
      </div>
    </EntryStage>
  )
}
